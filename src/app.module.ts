import { Module } from '@nestjs/common';
import { StudentsModule } from './students/students.module';
import { TicketsModule } from './tickets/tickets.module';
import { QrModule } from './qr/qr.module';
import { MailingModule } from './mailing/mailing.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      serveRoot: '/',
    }),
    StudentsModule,
    TicketsModule,
    QrModule,
    MailingModule,
  ],
})
export class AppModule {}
