import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { StripeService } from '../../stripe/stripe.service';
import { ConfigService } from '@nestjs/config';
import { CreateCheckoutSessionDto } from '../dto/create-checkout-session.dto';
import { BillingInterval } from '@app-types/enums/billing-interval.enum';
import { AuthUser } from '@app-types/authUser.type';
import { UsersService } from '@modules/users/users.service';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(PlanPrice)
    private readonly priceRepository: Repository<PlanPrice>,
    private readonly stripeService: StripeService,
    private readonly configService: ConfigService,
    private readonly userService: UsersService,
  ) {}

  async createCheckoutSession(
    authUser: AuthUser,
    dto: CreateCheckoutSessionDto,
  ) {
    const user = await this.userService.findExistUserById(authUser.userId);
    const price = await this.priceRepository.findOne({
      where: { id: dto.priceId },
      relations: ['plan'],
    });

    if (!price) {
      throw new NotFoundException('Price not found');
    }

    const stripe = this.stripeService.getClient();

    const session = await stripe.checkout.sessions.create({
      customer: user.stripeCustomerId,

      line_items: [
        {
          price: price.stripePriceId,
          quantity: dto.quantity ?? 1,
        },
      ],

      mode:
        price.interval === BillingInterval.ONE_TIME
          ? 'payment'
          : 'subscription',

      success_url: this.configService.get<string>('stripe.successUrl'),
      cancel_url: this.configService.get<string>('stripe.cancelUrl'),

      metadata: {
        userId: user.id,
        planId: price.plan.id,
        planPriceId: price.id,
      },
    });

    return {
      checkoutUrl: session.url,
    };
  }
}
