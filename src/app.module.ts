import { Module } from '@nestjs/common';
import { StudentsModule } from './students/students.module';
import { TicketsModule } from './tickets/tickets.module';
import { QrModule } from './qr/qr.module';
import { MailingModule } from './mailing/mailing.module';

@Module({
  imports: [StudentsModule, TicketsModule, QrModule, MailingModule],
})
export class AppModule {}
