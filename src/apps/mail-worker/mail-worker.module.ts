import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HeaderResolver, I18nModule, QueryResolver } from 'nestjs-i18n';

import configuration from '../../config/configuration';
import { validateEnv } from '@config/env-validation';
import { MailProcessor } from '@modules/mail/queue/mail.processor';
import { TemplateService } from '@modules/mail/templates/template.service';
import { NodemailerProvider } from '@modules/mail/providers/nodemailer.provider';
import { SendgridProvider } from '@modules/mail/providers/sendgrid.provider';
import { MailProviderFactory } from '@modules/mail/providers/provider.factory';
import { resolveI18nPath } from '@common/utils/runtime-path.util';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: `.env.${process.env.NODE_ENV || 'development'}`,
      validate: validateEnv,
    }),
    I18nModule.forRoot({
      fallbackLanguage: 'en',

      loaderOptions: {
        path: resolveI18nPath(__dirname),
        watch: false,
      },

      resolvers: [new QueryResolver(['lang']), new HeaderResolver(['x-lang'])],
    }),
  ],
  providers: [
    TemplateService,
    MailProcessor,
    NodemailerProvider,
    SendgridProvider,
    MailProviderFactory,
  ],
})
export class MailWorkerModule {}
