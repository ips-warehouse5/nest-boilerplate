import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Plan } from '@database/entities/plan.entity';
import { CreatePlanDto } from '../dto/create-plan.dto';
import { StripeService } from '../../stripe/stripe.service';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { BillingInterval } from '@app-types/enums/billing-interval.enum';
import { CreatePlanPriceDto } from '../dto/create-plan-price.dto';

@Injectable()
export class PlansService {
  constructor(
    @InjectRepository(Plan)
    private readonly planRepository: Repository<Plan>,

    @InjectRepository(PlanPrice)
    private readonly planPriceRepository: Repository<PlanPrice>,

    private readonly stripeService: StripeService,
  ) {}

  async createPlan(dto: CreatePlanDto): Promise<Plan> {
    const stripe = this.stripeService.getClient();

    const product = await stripe.products.create({
      name: dto.name,
      description: dto.description,
    });

    const plan = this.planRepository.create({
      name: dto.name,
      description: dto.description,
      type: dto.type,
      stripeProductId: product.id,
    });

    return this.planRepository.save(plan);
  }

  async findAll(): Promise<Plan[]> {
    return this.planRepository.find();
  }

  async createPrice(
    planId: string,
    dto: CreatePlanPriceDto,
  ): Promise<PlanPrice> {
    const plan = await this.planRepository.findOne({
      where: { id: planId },
    });

    if (!plan) {
      throw new Error('Plan not found');
    }

    const stripe = this.stripeService.getClient();

    const stripePrice = await stripe.prices.create({
      unit_amount: dto.amount * 100,
      currency: dto.currency,
      product: plan.stripeProductId,
      recurring:
        dto.interval !== BillingInterval.ONE_TIME
          ? { interval: dto.interval }
          : undefined,
    });

    const price = this.planPriceRepository.create({
      plan,
      amount: dto.amount,
      currency: dto.currency,
      interval: dto.interval,
      stripePriceId: stripePrice.id,
    });

    return this.planPriceRepository.save(price);
  }

  async getActivePlans(): Promise<Plan[]> {
    return this.planRepository.find({
      where: {
        isActive: true,
      },
      relations: ['prices'],
    });
  }

  async getPlanById(id: string): Promise<Plan> {
    const plan = await this.planRepository.findOne({
      where: {
        id,
        isActive: true,
      },
      relations: ['prices'],
    });
    if (!plan) {
      throw new BadRequestException('Plan not found');
    }
    return plan;
  }
}
