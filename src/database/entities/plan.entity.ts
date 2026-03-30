import { Column, Entity, OneToMany } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { PlanType } from '@app-types/enums/plan-type.enum';
import { BaseEntity } from './base.entity';
import { PlanPrice } from './plan-price.entity';

@Entity('plans')
export class Plan extends BaseEntity {
  @ApiProperty()
  @Column()
  name!: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  description?: string;

  @ApiProperty({ enum: PlanType })
  @Column({
    type: 'enum',
    enum: PlanType,
  })
  type!: PlanType;

  @ApiProperty()
  @Column()
  stripeProductId!: string;

  @ApiProperty()
  @Column({ default: true })
  isActive!: boolean;

  @OneToMany(() => PlanPrice, (price) => price.plan)
  prices!: PlanPrice[];
}
