import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import sharp from 'sharp';
import { QrService } from 'src/qr/qr.service';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

@Injectable()
export class MailingService {
  private readonly logger = new Logger(MailingService.name);
  private transporter: nodemailer.Transporter;
  // Caches
  private bgCache?: { buf: Buffer; width: number; height: number };
  private ticketImageCache: Map<string, Buffer> = new Map();
  private templateCache: Map<string, string> = new Map();

  constructor(private readonly qrService: QrService) {
    // Crear transporter usando variables de entorno
    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT
      ? parseInt(process.env.SMTP_PORT, 10)
      : 587;
    const secure = process.env.SMTP_SECURE === 'true';

    if (!host) {
      this.logger.warn(
        'SMTP_HOST no configurado. MailingService intentará usar defaults y fallará al enviar.',
      );
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });

    // Opcional: ajustar concurrencia y cache de sharp
    try {
      const conc = process.env.SHARP_CONCURRENCY
        ? Number(process.env.SHARP_CONCURRENCY)
        : undefined;
      if (Number.isFinite(conc!)) sharp.concurrency(conc!);
      sharp.cache({ files: 128, items: 256, memory: 256 });
    } catch {}
  }

  private async renderTemplatePublic(
    fileName: string,
    vars: Record<string, string>,
  ): Promise<string> {
    const tplPath = path.resolve(process.cwd(), 'public', 'mails', fileName);
    let tpl = this.templateCache.get(tplPath);
    if (!tpl) {
      tpl = await fs.readFile(tplPath, 'utf8');
      this.templateCache.set(tplPath, tpl);
    }
    return tpl.replace(/{{\s*([\w]+)\s*}}/g, (_, k) => vars[k] ?? '');
  }

  async emailToClient(buyerEmail: string, transactionId: string) {
    const from =
      process.env.FROM_EMAIL || process.env.SMTP_USER || 'no-reply@example.com';

    // Ícono de check como cid para compatibilidad
    const checkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" role="img" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="rgba(255,255,255,0.06)"/><path d="M7.5 12.5l2.5 2.5L16.5 9" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
    let pngBuffer: Buffer | null = null;
    try {
      const svgBuffer = Buffer.from(checkSvg, 'utf8');
      pngBuffer = await sharp(svgBuffer)
        .png({ quality: 90 })
        .resize(44, 44)
        .toBuffer();
    } catch (err) {
      this.logger.warn(
        'Sharp conversion failed, attaching SVG fallback',
        (err as Error).message,
      );
      pngBuffer = null;
    }
    const attachments: nodemailer.SendMailOptions['attachments'] = [];
    if (pngBuffer) {
      attachments.push({
        filename: 'check.png',
        content: pngBuffer,
        cid: 'check-icon',
        contentType: 'image/png',
      });
    } else {
      attachments.push({
        filename: 'check.svg',
        content: checkSvg,
        cid: 'check-icon',
        contentType: 'image/svg+xml',
      });
    }

    // Render del HTML desde public/mails/email-client.html
    const html = await this.renderTemplatePublic('email-client.html', {
      year: String(new Date().getFullYear()),
      transactionId,
    });

    try {
      const info = await this.transporter.sendMail({
        from,
        to: buyerEmail,
        subject: 'Confirmación de reserva',
        html,
        attachments,
      });
      this.logger.log(
        `Email de confirmación enviado a ${buyerEmail}. messageId=${info.messageId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error enviando email de confirmación a ${buyerEmail}: ${(error as Error).message}`,
      );
    }
  }

  async emailToAdmin(tickets: any[], transactionId: string) {
    const from =
      process.env.FROM_EMAIL || process.env.SMTP_USER || 'no-reply@example.com';
    const to = process.env.ADMIN_EMAIL || 'admin@entradas.com';
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';

    const buyerFirst = tickets[0]?.buyerName ?? tickets[0]?.firstName ?? '';
    const buyerLast = tickets[0]?.buyerLastName ?? tickets[0]?.lastName ?? '';
    const buyerFullName = `${buyerFirst} ${buyerLast}`.trim() || 'N/A';

    const ticketRows = tickets
      .map(
        (t, idx) => `
            <tr>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:13px;">${idx + 1}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;">${t.firstName || ''} ${t.lastName || ''}</td>
                <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;">${t.student?.name || 'N/A'} ${t.student?.lastName || ''}</td>
            </tr>
        `,
      )
      .join('');

    const html = await this.renderTemplatePublic('email-admin.html', {
      buyerName: buyerFullName,
      buyerEmail: tickets[0]?.buyerEmail || 'N/A',
      totalTickets: String(tickets.length),
      ticketRows,
      year: String(new Date().getFullYear()),
    });

    const mailOptions: nodemailer.SendMailOptions = {
      from,
      to,
      subject: `Nueva Reserva — ${tickets.length} entrada${tickets.length > 1 ? 's' : ''}`,
      html,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(
        `Email de nueva reserva enviado al admin ${to}. messageId=${info.messageId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error enviando email al administrador: ${(error as Error).message}`,
      );
    }
  }

  async emailDesignedTickets(
    buyerEmail: string,
    transactionId: string,
    tickets: any[],
  ) {
    const from =
      process.env.FROM_EMAIL || process.env.SMTP_USER || 'no-reply@example.com';
    const conc = process.env.TICKET_IMAGE_CONCURRENCY
      ? Math.max(1, Number(process.env.TICKET_IMAGE_CONCURRENCY))
      : 3;
    const items: Array<{ t: any; png: Buffer }> = [];
    let i = 0;
    // Concurrencia limitada para no saturar CPU
    const workers = new Array(conc).fill(0).map(async () => {
      while (true) {
        const idx = i++;
        if (idx >= tickets.length) break;
        const t = tickets[idx];
        const png = await this.buildTicketImage(t);
        items[idx] = { t, png };
      }
    });
    await Promise.all(workers);

    const list = items
      .map(
        ({ t }, ix) => `
                <li style="margin-bottom:8px;">Entrada ${ix + 1}: ${(t.firstName || '') + ' ' + (t.lastName || '')}</li>
            `,
      )
      .join('');

    const html = await this.renderTemplatePublic(
      'email-designed-tickets.html',
      {
        transactionId,
        itemsList: list,
        year: String(new Date().getFullYear()),
      },
    );

    const attachments = items.map(({ t, png }, i) => ({
      filename: this.buildAttachmentFilename(t, i),
      content: png,
      contentType: 'image/png',
      contentDisposition: 'attachment',
    }));

    await this.transporter.sendMail({
      from,
      to: buyerEmail,
      subject: `Tus entradas`,
      html,
      attachments,
    });
  }

  private async buildTicketImage(ticket: any): Promise<Buffer> {
    await this.loadBackgroundOnce();
    const bg = this.bgCache!;
    const width = bg.width;
    const height = bg.height;

    // Panel derecho (zona de color fuerte) centrado del QR
    const RIGHT_PANEL_START_RATIO = process.env.RIGHT_PANEL_START_RATIO
      ? Math.min(
          0.95,
          Math.max(0.05, Number(process.env.RIGHT_PANEL_START_RATIO)),
        )
      : 0.62;

    const panelLeft = 800;
    const panelWidth = 380;

    // Generar QR
    const QR_SCALE = process.env.TICKET_QR_SCALE
      ? Math.min(0.95, Math.max(0.1, Number(process.env.TICKET_QR_SCALE)))
      : 0.6;
    const qrSide = Math.round(Math.min(panelWidth, height) * QR_SCALE) - 24; // ajuste fino de tamaño para encaje visual
    const qrPng = await this.qrService.genBufferPngQr(ticket.codeQr, qrSide);

    // Reservas y márgenes
    const margin = Math.max(12, Math.round(Math.min(width, height) * 0.02));
    const baseFont = Math.max(14, Math.round(qrSide * 0.12)); // más pequeño y proporcionado
    const minFont = process.env.TICKET_NAME_MIN_FONT
      ? Math.max(8, Number(process.env.TICKET_NAME_MIN_FONT))
      : 10;
    const textReserveH = baseFont + 28;
    const spacing = Math.max(8, Math.round(qrSide * 0.08));

    // Offsets finos configurables para mover el QR sin tocar código
    const OFFSET_X = process.env.TICKET_QR_OFFSET_X
      ? Number(process.env.TICKET_QR_OFFSET_X)
      : -2;
    const OFFSET_Y = process.env.TICKET_QR_OFFSET_Y
      ? Number(process.env.TICKET_QR_OFFSET_Y)
      : -3;

    // Centrado base del QR dentro del panel y offsets aplicados
    const baseTop = Math.round((height - qrSide) / 2);
    const qrTop = Math.max(margin, baseTop + OFFSET_Y);

    // Centrar horizontalmente el QR dentro del panel derecho + offset a la derecha (baseline +15)
    const baseLeft = panelLeft + Math.round((panelWidth - qrSide) / 2) + 15;
    const qrLeft = baseLeft + OFFSET_X;

    // Texto (nombre + apellido) debajo del QR con auto-escalado para evitar corte
    const fullName =
      `${ticket.firstName || ''} ${ticket.lastName || ''}`.trim() || 'Entrada';
    const textWidth = panelWidth;
    const estTextWidth = (chars: number, f: number) => chars * f * 0.58;
    const maxTextWidth = textWidth - 16;
    const splitAtSpace = (s: string) => {
      const parts = s.trim().split(/\s+/);
      if (parts.length <= 1) return [s];
      const mid = Math.ceil(parts.length / 2);
      return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
    };
    let line1 = fullName;
    let line2 = '';
    let fontSize = baseFont;
    if (estTextWidth(fullName.length, fontSize) > maxTextWidth) {
      fontSize = Math.max(
        minFont,
        Math.floor(maxTextWidth / (fullName.length * 0.58)),
      );
      if (estTextWidth(fullName.length, fontSize) > maxTextWidth) {
        const [l1, l2] = splitAtSpace(fullName);
        line1 = l1;
        line2 = l2;
      }
    }
    const LINES = line2 ? 2 : 1;
    const lineGap = Math.max(6, Math.round(fontSize * 0.25));
    const textSvgH = LINES === 2 ? fontSize * 2 + lineGap + 24 : fontSize + 30;
    const nameColor = process.env.TICKET_NAME_COLOR || '#78C8FF'; // celeste de "¡Te esperamos!" (entrada Homenajes)
    const nameOpacity = process.env.TICKET_NAME_OPACITY
      ? Math.min(1, Math.max(0.2, Number(process.env.TICKET_NAME_OPACITY)))
      : 1.0;
    const y1 =
      LINES === 2 ? Math.round(fontSize + 8) : Math.round(fontSize + 10);
    const y2 = y1 + fontSize + lineGap;
    const textSvg = `
        <svg xmlns='http://www.w3.org/2000/svg' width='${textWidth}' height='${textSvgH}'>
            <style>
            .name { 
              font-family: 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif; 
              font-size: ${fontSize}px; 
              font-weight: 600; 
              fill: ${nameColor}; 
              opacity: ${nameOpacity}; 
              letter-spacing: 0.3px;
            }
            </style>
            <text x='50%' y='${y1}' text-anchor='middle' class='name'>${line1}</text>
            ${line2 ? `<text x='50%' y='${y2}' text-anchor='middle' class='name'>${line2}</text>` : ''}
        </svg>`;
    const textBuf = Buffer.from(textSvg, 'utf8');

    const qrBottom = qrTop + qrSide;
    const availableSpace = height - qrBottom;
    const textTop = qrBottom + Math.round((availableSpace - textSvgH) / 2) - 70;
    const textLeft = panelLeft + 12;

    // Cache key para no recomponer si se reenvía
    const cacheKey = `${ticket.id || ticket.codeQr}:${panelLeft}:${panelWidth}:${qrSide}:${line1}:${line2}:${fontSize}:${OFFSET_X}:${OFFSET_Y}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    const composed = await sharp(bg.buf)
      .composite([
        { input: qrPng, top: qrTop, left: qrLeft },
        { input: textBuf, top: textTop, left: textLeft },
      ])
      .png({ compressionLevel: 6, adaptiveFiltering: false, effort: 1 })
      .toBuffer();
    this.setCache(cacheKey, composed);
    return composed;
  }
  private getCache(key: string): Buffer | undefined {
    return this.ticketImageCache.get(key);
  }
  private setCache(key: string, value: Buffer) {
    const max = process.env.TICKET_IMAGE_CACHE_MAX
      ? Math.max(10, Number(process.env.TICKET_IMAGE_CACHE_MAX))
      : 200;
    if (this.ticketImageCache.size >= max) {
      const firstKey = this.ticketImageCache.keys().next().value;
      if (firstKey) this.ticketImageCache.delete(firstKey);
    }
    this.ticketImageCache.set(key, value);
  }

  private async loadBackgroundOnce(): Promise<void> {
    if (this.bgCache) return;
    const rawBg = process.env.TICKET_BG_PATH;
    const candidates: string[] = [];
    if (rawBg && rawBg.trim()) {
      const p = rawBg.trim();
      candidates.push(path.isAbsolute(p) ? p : path.resolve(process.cwd(), p));
    }
    candidates.push(
      // Fondo actual: muestra "Homenajes" (el anterior queda como ticket-bg.png)
      path.resolve(process.cwd(), 'assets', 'ticket-bg-homenajes.png'),
      path.resolve(process.cwd(), 'src', 'assets', 'ticket-bg-homenajes.png'),
      path.resolve(process.cwd(), 'assets', 'ticket-bg.png'),
      path.resolve(process.cwd(), 'assets', 'ticket-bg.svg'),
      path.resolve(process.cwd(), 'src', 'assets', 'ticket-bg.png'),
      path.resolve(process.cwd(), 'src', 'assets', 'ticket-bg.svg'),
    );
    let bgBuf: Buffer | null = null;
    for (const p of candidates) {
      try {
        bgBuf = await fs.readFile(p);
        this.logger.log(`Ticket background loaded: ${p}`);
        break;
      } catch {}
    }
    if (!bgBuf) {
      this.logger.warn(
        'No background found in assets or TICKET_BG_PATH. Using fallback SVG background.',
      );
      const fallbackSvg = `
            <svg xmlns='http://www.w3.org/2000/svg' width='1200' height='628' viewBox='0 0 1200 628'>
                <defs>
                <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
                    <stop offset='0%' stop-color='#8b5cf6'/>
                    <stop offset='100%' stop-color='#6d28d9'/>
                </linearGradient>
                </defs>
                <rect width='1200' height='628' fill='url(#g)'/>
                <rect x='0' y='0' width='760' height='628' fill='rgba(255,255,255,0.08)'/>
            </svg>`;
      bgBuf = Buffer.from(fallbackSvg, 'utf8');
    }
    const meta = await sharp(bgBuf).metadata();
    this.bgCache = {
      buf: bgBuf,
      width: meta.width ?? 1200,
      height: meta.height ?? 628,
    };
  }

  private buildAttachmentFilename(t: any, idx: number): string {
    const fullName = `${(t.firstName || '').toString().trim()} ${(
      t.lastName || ''
    )
      .toString()
      .trim()}`.trim();
    const base =
      fullName ||
      (t.student?.name
        ? `${t.student.name} ${t.student?.lastName || ''}`.trim()
        : '') ||
      'entrada';
    // Normaliza, quita acentos y caracteres no permitidos en archivos, limita longitud
    let safe = base
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // quitar diacríticos
      .replace(/[^a-zA-Z0-9\-_\. ]+/g, ' ') // solo alfanum, guion, guion bajo, punto y espacio
      .trim()
      .replace(/\s+/g, '-') // espacios a guiones
      .replace(/-+/g, '-') // colapsar guiones
      .slice(0, 48);
    if (!safe) safe = 'entrada';
    // Aseguramos unicidad con el índice 1-based
    return `entrada-${safe}-${idx + 1}.png`;
  }
}
