import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { ConfigService } from '@nestjs/config';
import { createMailQueue } from './queue/mail.queue';
import { TemplateService } from './templates/template.service';
import { NodemailerProvider } from './providers/nodemailer.provider';
import { SendgridProvider } from './providers/sendgrid.provider';
import { MailProviderFactory } from './providers/provider.factory';

@Module({
  providers: [
    MailService,
    TemplateService,
    NodemailerProvider,
    SendgridProvider,
    MailProviderFactory,
    {
      provide: 'MAIL_QUEUE',
      useFactory: (configService: ConfigService) =>
        createMailQueue(configService),
      inject: [ConfigService],
    },
  ],
  exports: [MailService],
})
export class MailModule {}
