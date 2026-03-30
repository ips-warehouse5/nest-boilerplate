import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Plan } from '@database/entities/plan.entity';
import { PlansService } from './services/plans.service';
import { AdminPlanController } from './controllers/admin-plan.controller';
import { StripeModule } from '../stripe/stripe.module';
import { PlanPrice } from '@database/entities/plan-price.entity';
import { PlanController } from './controllers/plan.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Plan, PlanPrice]), StripeModule],
  providers: [PlansService],
  controllers: [AdminPlanController, PlanController],
})
export class PlansModule {}
