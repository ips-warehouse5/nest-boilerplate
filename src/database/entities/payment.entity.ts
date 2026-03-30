import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentStatus } from '@app-types/enums/payment-status.enum';
import { BaseEntity } from './base.entity';
import { User } from './user.entity';
import { Plan } from './plan.entity';
import { PlanPrice } from './plan-price.entity';

@Entity('payments')
export class Payment extends BaseEntity {
  @ApiProperty()
  @Column()
  userId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ApiProperty()
  @Column()
  planId!: string;

  @ManyToOne(() => Plan)
  @JoinColumn({ name: 'planId' })
  plan!: Plan;

  @ApiProperty()
  @Column()
  planPriceId!: string;

  @ManyToOne(() => PlanPrice)
  @JoinColumn({ name: 'planPriceId' })
  planPrice!: PlanPrice;

  @ApiProperty()
  @Column()
  stripeSessionId!: string;

  @ApiProperty()
  @Column({ nullable: true })
  stripePaymentIntentId?: string;

  @ApiProperty()
  @Column()
  amount!: number;

  @ApiProperty()
  @Column()
  currency!: string;

  @ApiProperty({ enum: PaymentStatus })
  @Column({
    type: 'enum',
    enum: PaymentStatus,
  })
  status!: PaymentStatus;

  @Column({ nullable: true })
  stripeInvoiceId?: string;
}
