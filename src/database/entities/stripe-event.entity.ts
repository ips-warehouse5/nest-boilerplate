import { Entity, PrimaryColumn, CreateDateColumn } from 'typeorm';

@Entity('stripe_events')
export class StripeEvent {
  @PrimaryColumn()
  id!: string;

  @CreateDateColumn()
  receivedAt!: Date;
}
