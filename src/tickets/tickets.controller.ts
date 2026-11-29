import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from 'src/auth/roles.guard';
import { Roles } from 'src/auth/roles.decorator';

@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'user')
  async getAllTickets() {
    const tickets = await this.ticketsService.getTickets();
    return {
      status: 'success',
      message: 'Tickets retrieved successfully',
      data: tickets,
    };
  }

  @Get('paid')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'user')
  async getAllTicketsPaids() {
    const tickets = await this.ticketsService.getTicketsPaids();
    return {
      status: 'success',
      message: 'Tickets retrieved successfully',
      data: tickets,
    };
  }

  @Get('qr/:codeQr')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'user')
  async getTicketByCodeQr(
    @Param('codeQr', new ParseUUIDPipe()) codeQr: string,
  ) {
    const ticket = await this.ticketsService.getTicketByCodeQr(codeQr);
    return {
      status: 'success',
      message: 'Ticket retrieved successfully',
      data: ticket,
    };
  }

  @Patch('qr/:codeQr')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'user')
  async updateIsInsideByCodeQr(
    @Param('codeQr', new ParseUUIDPipe()) codeQr: string,
  ) {
    const updated = await this.ticketsService.updateIsInsideByCodeQr(codeQr);
    return {
      status: 'success',
      message: 'Ticket updated successfully',
      data: updated,
    };
  }

  @Post()
  async createTicket(@Body() ticketData: CreateTicketDto) {
    const tickets = await this.ticketsService.createMultipleTickets(ticketData);
    return {
      status: 'success',
      message: 'Tickets created successfully',
      data: tickets,
    };
  }

  @Get('transactions/:transactionId')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  async confirmPaymentPage(
    @Param('transactionId', new ParseUUIDPipe()) transactionId: string,
  ) {
    try {
      const updated =
        await this.ticketsService.updateByTransactionId(transactionId);
      const sent =
        await this.ticketsService.sendEntradasByTransactionId(transactionId);
      return {
        status: 'success',
        message: 'Entradas generadas y enviadas correctamente',
        updated: Array.isArray(updated) ? updated.length : (updated ?? 0),
        ...sent,
      };
    } catch (error: any) {
      console.error('confirmAndSend error:', error);
      return {
        status: 'error',
        message: 'Ocurrió un error al procesar la transacción.',
        detail: error?.message ?? String(error),
      };
    }
  }
}
