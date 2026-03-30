import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsService } from './services/payments.service';
import { PaymentsController } from './controllers/payments.controller';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { StripeModule } from '../stripe/stripe.module';
import { BillingModule } from '@modules/billing/billing.module';
import { WebhookController } from './controllers/webhook.controller';
import { PaymentsWebhookService } from './services/payments-webhook.service';
import { UsersModule } from '@modules/users/users.module';
import { LoggerService } from '@common/logger/logger.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PlanPrice]),
    StripeModule,
    BillingModule,
    UsersModule,
  ],
  providers: [PaymentsService, PaymentsWebhookService, LoggerService],
  controllers: [PaymentsController, WebhookController],
})
export class PaymentsModule {}
