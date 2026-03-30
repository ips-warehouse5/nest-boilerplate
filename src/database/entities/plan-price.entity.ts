import { Entity, Column, ManyToOne } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Plan } from './plan.entity';
import { BillingInterval } from '@app-types/enums/billing-interval.enum';
import { BaseEntity } from './base.entity';

@Entity('plan_prices')
export class PlanPrice extends BaseEntity {
  @ApiProperty()
  @ManyToOne(() => Plan, { onDelete: 'CASCADE' })
  plan!: Plan;

  @ApiProperty()
  @Column()
  amount!: number;

  @ApiProperty()
  @Column({ default: 'usd' })
  currency!: string;

  @ApiProperty({ enum: BillingInterval })
  @Column({
    type: 'enum',
    enum: BillingInterval,
  })
  interval!: BillingInterval;

  @ApiProperty()
  @Column()
  stripePriceId!: string;

  @ApiProperty()
  @Column({ default: true })
  isActive!: boolean;
}
