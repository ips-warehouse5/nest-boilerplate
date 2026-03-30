import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionStatus } from '@app-types/enums/subscription-status.enum';
import { BaseEntity } from './base.entity';
import { User } from './user.entity';
import { Plan } from './plan.entity';

@Entity('subscriptions')
export class Subscription extends BaseEntity {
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
  stripeSubscriptionId!: string;

  @ApiProperty({ enum: SubscriptionStatus })
  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
  })
  status!: SubscriptionStatus;

  @ApiProperty()
  @Column({ type: 'timestamp' })
  currentPeriodStart!: Date;

  @ApiProperty()
  @Column({ type: 'timestamp' })
  currentPeriodEnd!: Date;
}
