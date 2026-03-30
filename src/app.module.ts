import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { I18nModule, QueryResolver, HeaderResolver } from 'nestjs-i18n';
import { join } from 'path';

import configuration from '@config/configuration';
import { getDatabaseConfig } from '@config/database.config';
import { validateEnv } from '@config/env-validation';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ThrottlerModule } from '@nestjs/throttler';

import { APP_GUARD } from '@nestjs/core';
import { LoggerService } from '@common/logger/logger.service';
import { LoggerMiddleware } from '@common/middleware/logger.middleware';
import { HealthModule } from './modules/health/health.module';
import { SocketModule } from '@modules/socket/socket.module';
import { MailModule } from '@modules/mail/mail.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { PlansModule } from '@modules/plans/plans.module';
import { PaymentsModule } from '@modules/payments/payments.module';
import { BillingModule } from '@modules/billing/billing.module';
import { SubscriptionsModule } from '@modules/subscriptions/subscriptions.module';
import { ThrottlerBehindProxyGuard } from '@common/guards/throttler-behind-proxy.guard';
import { resolveI18nPath } from '@common/utils/runtime-path.util';
import { PasswordResetModule } from '@modules/password-reset/password-reset.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: `.env.${process.env.NODE_ENV || 'development'}`,
      validate: validateEnv,
    }),

    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000, // 1 minute
          limit: 10,
        },
      ],
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        getDatabaseConfig(configService),
    }),

    I18nModule.forRoot({
      fallbackLanguage: 'en',

      loaderOptions: {
        path: resolveI18nPath(__dirname),
        watch: true,
      },

      resolvers: [new QueryResolver(['lang']), new HeaderResolver(['x-lang'])],
    }),

    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),

    AuthModule,
    UsersModule,
    HealthModule,
    SocketModule,
    MailModule,
    PlansModule,
    PaymentsModule,
    BillingModule,
    SubscriptionsModule,
    PasswordResetModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerBehindProxyGuard,
    },
    LoggerService,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('{*path}');
  }
}
