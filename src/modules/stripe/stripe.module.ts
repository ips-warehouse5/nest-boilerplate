import { Module } from '@nestjs/common';
import Stripe from 'stripe';
import { STRIPE_CLIENT } from './stripe.constants';
import { StripeService } from './stripe.service';
import { ConfigService } from '@nestjs/config';

@Module({
  providers: [
    {
      provide: STRIPE_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return new Stripe(configService.get<string>('stripe.secretKey', ''), {
          apiVersion: '2026-02-25.clover',
        });
      },
    },
    StripeService,
  ],
  exports: [StripeService],
})
export class StripeModule {}
