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
    // Servir HTML inline con el tx embebido para evitar problemas de redirect a la SPA
    const tx = encodeURIComponent(_transactionId);

    const backendBase = process.env.BACKEND_URL?.replace(/\/$/, '') || '';

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Confirmando pago…</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;text-align:center;padding:40px;background:#fafafa}
    .spinner{margin:40px auto;width:64px;height:64px;border:8px solid #eee;border-top-color:#007bff;border-radius:50%;animation:spin 1s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}.hidden{display:none}.msg{margin-top:20px;font-size:1.05rem}.error{color:#b00}.success{color:#080}
    .details{margin-top:12px;color:#666;font-size:0.95rem}
  </style>
</head>
<body>
  <h1>Confirmando pago…</h1>
  <div id="status">
    <div class="spinner" id="spinner"></div>
    <div class="msg" id="msg">Generando y enviando tus entradas. Por favor espera…</div>
    <div class="details" id="details"></div>
  </div>
  <script>
    (function(){
      const tx = "${tx}";
      const base = ${backendBase ? JSON.stringify(backendBase) : 'window.location.origin'};
      const apiUrl = base + '/tickets/transactions/' + tx + '/confirm-and-send';
      fetch(apiUrl, { method: 'GET', headers: { 'Accept': 'application/json' } })
        .then(async res => {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            const text = await res.text();
            throw new Error('Respuesta no JSON: ' + text.slice(0, 500));
          }
          return res.json();
        })
        .then(data => {
          document.getElementById('spinner').classList.add('hidden');
          if (data?.status === 'success') {
            document.getElementById('msg').textContent = 'Entradas generadas y enviadas correctamente.';
            document.getElementById('msg').classList.add('success');
            document.getElementById('details').textContent = 'Se enviaron ' + (data && (data.sentCount ?? (data.attachments && data.attachments.length) ?? data.updated ?? 0)) + ' entradas.';
          } else {
            document.getElementById('msg').textContent = (data?.message || 'Error procesando la transacción') + (data?.detail ? ': ' + data.detail : '');
            document.getElementById('msg').classList.add('error');
            document.getElementById('details').textContent = data?.detail ?? '';
          }
        })
        .catch(err => {
          document.getElementById('spinner').classList.add('hidden');
          document.getElementById('msg').textContent = 'Ocurrió un error al procesar la transacción. ' + (err.message || '');
          document.getElementById('msg').classList.add('error');
          document.getElementById('details').textContent = '';
          console.error(err);
        });
    })();
  </script>
</body>
</html>`;
    res.type('html').send(html);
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
