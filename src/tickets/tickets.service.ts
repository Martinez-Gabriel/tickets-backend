import {
  BadRequestException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { v4 as uuidv4 } from 'uuid';
import { MailingService } from 'src/mailing/mailing.service';
import { Prisma } from '@prisma/client';
import { formatName } from 'src/common/utils/format-name';

@Injectable()
export class TicketsService {
  constructor(
    private prisma: PrismaService,
    private mailingService: MailingService,
  ) {}

  // Listado básico
  async getTickets() {
    return this.prisma.ticket.findMany({
      where: { deletedAt: null },
      include: {
        student: { select: { name: true, lastName: true } },
      },
    });
  }

  async getTicketsPaids() {
    return this.prisma.ticket.findMany({
      where: { deletedAt: null, isPaid: true },
      include: {
        student: { select: { name: true, lastName: true } },
      },
    });
  }

  async getTicketByCodeQr(codeQr: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { codeQr, deletedAt: null },
      select: {
        codeQr: true,
        firstName: true,
        lastName: true,
        isInside: true,
        student: { select: { name: true, lastName: true } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return ticket;
  }

  async createMultipleTickets(ticketData: CreateTicketDto) {
    if (!ticketData.participants?.length) {
      throw new BadRequestException('Debes enviar al menos un participante');
    }

    const student = await this.prisma.student.findFirst({
      where: { id: ticketData.studentId, deletedAt: null },
    });
    if (!student) {
      throw new NotFoundException(
        `Estudiante con ID: ${ticketData.studentId} no encontrado`,
      );
    }

    const transactionId = uuidv4();

    const ticketsData = ticketData.participants.map((p) => ({
      studentId: ticketData.studentId,
      buyerName: formatName(ticketData.buyerName),
      buyerLastName: formatName(ticketData.buyerLastName),
      buyerEmail: ticketData.buyerEmail,
      firstName: formatName(p.firstName),
      lastName: formatName(p.lastName),
      codeQr: uuidv4(),
      transactionId,
    }));

    try {
      await this.prisma.ticket.createMany({ data: ticketsData });
    } catch (e) {
      if (e instanceof HttpException) throw e;
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        // Único (por ejemplo codeQr) — improbable por UUID, pero lo mapeamos
        throw new BadRequestException(
          'Conflicto de datos únicos al crear tickets',
        );
      }
      throw new InternalServerErrorException('Error al crear los tickets');
    }

    const tickets = await this.prisma.ticket.findMany({
      where: { transactionId, deletedAt: null },
      include: { student: true },
    });

    try {
      await this.mailingService.emailToClient(
        ticketData.buyerEmail,
        transactionId,
      );
    } catch {}
    try {
      await this.mailingService.emailToAdmin(tickets, transactionId);
    } catch {}

    return tickets;
  }

  async updateByTransactionId(transactionId: string) {
    const result = await this.prisma.ticket.updateMany({
      where: { transactionId, deletedAt: null },
      data: { isPaid: true },
    });
    if (result.count === 0) {
      throw new NotFoundException(
        'No se encontraron tickets para esta transacción',
      );
    }
    return this.prisma.ticket.findMany({
      where: { transactionId, deletedAt: null },
    });
  }

  async updateIsInsideByCodeQr(codeQr: string) {
    const current = await this.prisma.ticket.findFirst({
      where: { codeQr, deletedAt: null },
      select: {
        codeQr: true,
        firstName: true,
        lastName: true,
        isInside: true,
        buyerName: true,
        buyerLastName: true,
        student: { select: { name: true, lastName: true } },
      },
    });
    if (!current) {
      throw new NotFoundException('Ticket no encontrado o eliminado');
    }

    const updated = await this.prisma.ticket.update({
      where: { codeQr },
      data: { isInside: !current.isInside },
      select: {
        codeQr: true,
        firstName: true,
        lastName: true,
        isInside: true,
        buyerName: true,
        buyerLastName: true,
        student: { select: { name: true, lastName: true } },
      },
    });

    return updated;
  }

  async sendEntradasByTransactionId(transactionId: string) {
    const tickets = await this.prisma.ticket.findMany({
      where: { transactionId, deletedAt: null },
    });
    if (tickets.length === 0) {
      throw new NotFoundException(
        'No se encontraron tickets para esta transacción',
      );
    }

    const byBuyer = new Map<string, typeof tickets>();
    for (const t of tickets) {
      const arr = byBuyer.get(t.buyerEmail) || [];
      arr.push(t);
      byBuyer.set(t.buyerEmail, arr);
    }

    for (const [buyerEmail, group] of byBuyer.entries()) {
      try {
        await this.mailingService.emailDesignedTickets(
          buyerEmail,
          transactionId,
          group,
        );
      } catch {}
    }

    return { sent: byBuyer.size, recipients: Array.from(byBuyer.keys()) };
  }
}
