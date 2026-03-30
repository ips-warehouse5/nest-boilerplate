import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subscription } from '@database/entities/subscription.entity';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { StripeService } from '@modules/stripe/stripe.service';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,

    @InjectRepository(PlanPrice)
    private readonly priceRepo: Repository<PlanPrice>,

    private readonly stripeService: StripeService,
  ) {}

  async changePlan(userId: string, newPlanPriceId: string) {
    const subscription = await this.subscriptionRepo.findOne({
      where: { userId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    const price = await this.priceRepo.findOne({
      where: { id: newPlanPriceId },
    });

    const stripe = this.stripeService.getClient();

    const stripeSubscription = await stripe.subscriptions.retrieve(
      subscription.stripeSubscriptionId,
    );

    const itemId = stripeSubscription.items.data[0].id;

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      items: [
        {
          id: itemId,
          price: price!.stripePriceId,
        },
      ],
      proration_behavior: 'create_prorations',
    });

    return { message: 'Subscription updated' };
  }

  async cancelSubscription(userId: string) {
    const subscription = await this.subscriptionRepo.findOne({
      where: { userId },
    });

    const stripe = this.stripeService.getClient();

    await stripe.subscriptions.update(subscription!.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    return { message: 'Subscription will cancel at period end' };
  }
}
