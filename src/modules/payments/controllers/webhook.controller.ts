import { Controller, Post, Req, Headers, RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';
import { StripeService } from '../../stripe/stripe.service';
import { ConfigService } from '@nestjs/config';
import { PaymentsWebhookService } from '../services/payments-webhook.service';

@Controller('payments/webhook')
export class WebhookController {
  constructor(
    private readonly stripeService: StripeService,
    private readonly configService: ConfigService,
    private readonly webhookService: PaymentsWebhookService,
  ) {}

  @Post()
  handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const stripe = this.stripeService.getClient();

    const event = stripe.webhooks.constructEvent(
      req.rawBody!,
      signature,
      this.configService.get<string>('stripe.webhookSecret', ''),
    );

    this.webhookService.processEvent(event).catch((err) => {
      console.error('Error processing webhook event: ', err);
    });

    return { received: true };
  }
}
