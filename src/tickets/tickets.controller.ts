import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { join } from 'path';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import type { Response } from 'express';

@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Get()
  async getAllTickets() {
    const tickets = await this.ticketsService.getTickets();
    return {
      status: 'success',
      message: 'Tickets retrieved successfully',
      data: tickets,
    };
  }

  @Get('qr/:codeQr')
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
  async confirmPaymentPage(
    @Param('transactionId', new ParseUUIDPipe()) _transactionId: string,
    @Res() res: Response,
  ) {
    const filePath = join(process.cwd(), 'public', 'confirm-payment-page.html');
    return res.sendFile(filePath, (err) => {
      if (err) {
        console.error('sendFile confirm-payment-page error:', err);
        const backendUrl = process.env.BACKEND_URL || '/';
        return res.redirect(backendUrl);
      }
    });
  }

  @Get('transactions/:transactionId/confirm-and-send')
  async confirmAndSend(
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
