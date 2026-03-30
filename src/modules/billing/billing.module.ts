import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from '@database/entities/payment.entity';
import { Subscription } from '@database/entities/subscription.entity';
import { StripeEvent } from '@database/entities/stripe-event.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Subscription, StripeEvent])],
  exports: [TypeOrmModule],
})
export class BillingModule {}
