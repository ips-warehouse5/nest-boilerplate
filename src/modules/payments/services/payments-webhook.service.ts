import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '@database/entities/payment.entity';
import { Subscription } from '@database/entities/subscription.entity';
import { PaymentStatus } from '@app-types/enums/payment-status.enum';
import { SubscriptionStatus } from '@app-types/enums/subscription-status.enum';
import { StripeEvent } from '@database/entities/stripe-event.entity';
import { LoggerService } from '@common/logger/logger.service';

@Injectable()
export class PaymentsWebhookService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,

    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,

    @InjectRepository(StripeEvent)
    private readonly stripeEventRepository: Repository<StripeEvent>,

    private readonly logger: LoggerService,
  ) {}

  async processEvent(event: Stripe.Event) {
    this.logger.log(
      `Processing Stripe event: ${event.type} (ID: ${event.id})`,
      PaymentsWebhookService.name,
    );
    const existing = await this.stripeEventRepository.findOne({
      where: { id: event.id },
    });
    if (existing) {
      return;
    }

    const stripeEvent = this.stripeEventRepository.create({ id: event.id });
    await this.stripeEventRepository.save(stripeEvent);

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event.data.object);
        break;

      case 'invoice.payment_succeeded':
        await this.handleInvoicePayment(event.data.object);
        break;

      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionCanceled(event.data.object);
        break;
    }
  }

  private async handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    const metadata = session.metadata;

    const payment = this.paymentRepository.create({
      userId: metadata!.userId,
      planId: metadata!.planId,
      planPriceId: metadata!.planPriceId,
      stripeSessionId: session.id,
      stripePaymentIntentId:
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : (session.payment_intent?.id ?? undefined),
      amount: session.amount_total! / 100,
      currency: session.currency ?? undefined,
      status: PaymentStatus.SUCCEEDED,
    });

    await this.paymentRepository.save(payment);

    if (session.subscription) {
      const existing = await this.subscriptionRepository.findOne({
        where: { userId: metadata!.userId },
      });

      const subscriptionData = {
        userId: metadata!.userId,
        planId: metadata!.planId,
        stripeSubscriptionId: session.subscription as string,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
      };

      if (existing) {
        await this.subscriptionRepository.update(existing.id, subscriptionData);
      } else {
        const subscription =
          this.subscriptionRepository.create(subscriptionData);
        await this.subscriptionRepository.save(subscription);
      }
    }
  }

  private async handleInvoicePayment(invoice: Stripe.Invoice) {
    const sub = invoice.parent?.subscription_details?.subscription;
    const subscriptionId = typeof sub === 'string' ? sub : sub?.id;
    if (!subscriptionId) return;

    await this.subscriptionRepository.update(
      { stripeSubscriptionId: subscriptionId },
      {
        status: SubscriptionStatus.ACTIVE,
      },
    );
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    const sub = invoice.parent?.subscription_details?.subscription;
    const subscriptionId = typeof sub === 'string' ? sub : sub?.id;
    if (!subscriptionId) return;

    await this.subscriptionRepository.update(
      { stripeSubscriptionId: subscriptionId },
      {
        status: SubscriptionStatus.PAST_DUE,
      },
    );
  }

  private async handleSubscriptionCanceled(subscription: Stripe.Subscription) {
    await this.subscriptionRepository.update(
      { stripeSubscriptionId: subscription.id },
      {
        status: SubscriptionStatus.CANCELED,
      },
    );
  }
}
