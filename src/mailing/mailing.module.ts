import { Module } from '@nestjs/common';
import { MailingService } from './mailing.service';
import { QrModule } from 'src/qr/qr.module';

@Module({
  imports: [QrModule],
  providers: [MailingService],
  exports: [MailingService],
})
export class MailingModule {}
