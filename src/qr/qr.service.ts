import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';

@Injectable()
export class QrService {
  private readonly DEFAULT_SIZE = 400;
  private readonly MARGIN = 2;
  private readonly ERROR_LEVEL: 'L' | 'M' | 'Q' | 'H' = 'M';

  async genBufferPngQr(code: string, size?: number): Promise<Buffer> {
    try {
      const width = size ?? this.DEFAULT_SIZE;
      const opts = {
        type: 'png',
        width,
        margin: this.MARGIN,
        errorCorrectionLevel: this.ERROR_LEVEL as any,
      };
      return await QRCode.toBuffer(code, opts);
    } catch (err) {
      throw new Error('QR generation failed: ' + (err as Error).message);
    }
  }
}
