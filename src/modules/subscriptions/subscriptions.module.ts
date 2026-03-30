import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subscription } from '@database/entities/subscription.entity';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { SubscriptionsService } from './services/subscriptions.service';
import { SubscriptionsController } from './controllers/subscriptions.controller';
import { StripeModule } from '@modules/stripe/stripe.module';

@Module({
  imports: [TypeOrmModule.forFeature([Subscription, PlanPrice]), StripeModule],
  providers: [SubscriptionsService],
  controllers: [SubscriptionsController],
})
export class SubscriptionsModule {}
