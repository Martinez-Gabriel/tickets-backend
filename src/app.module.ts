import { Module } from '@nestjs/common';
import { StudentsModule } from './students/students.module';
import { TicketsModule } from './tickets/tickets.module';
import { QrModule } from './qr/qr.module';
import { MailingModule } from './mailing/mailing.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    StudentsModule,
    TicketsModule,
    QrModule,
    MailingModule,
    HealthModule,
    UsersModule,
    AuthModule,
    // Serve static last so API routes (GET/POST) are handled by Nest first.
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      serveRoot: '/',
    }),
  ],
})
export class AppModule {}
