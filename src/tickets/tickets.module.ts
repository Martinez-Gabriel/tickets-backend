import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { PrismaService } from 'src/prisma.service';
import { MailingModule } from 'src/mailing/mailing.module';

@Module({
  imports: [MailingModule],
  controllers: [TicketsController],
  providers: [TicketsService, PrismaService],
})
export class TicketsModule {}
