import { Entity, Column, ManyToOne, Index, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { BaseEntity } from './base.entity';

@Entity('user_sessions')
export class Session extends BaseEntity {
  @Index()
  @Column()
  user_id!: string;

  @ManyToOne(() => User, (user) => user.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ nullable: true })
  refresh_token_hash!: string;

  @Column({ nullable: true })
  device_name!: string;

  @Column({ nullable: true })
  device_type!: string;

  @Column({ nullable: true })
  browser!: string;

  @Column({ nullable: true })
  os!: string;

  @Column({ nullable: true })
  user_agent!: string;

  @Column({ nullable: true })
  ip_address!: string;

  @Column({ type: 'timestamp', nullable: true })
  last_active_at!: Date;

  @Index()
  @Column({ type: 'timestamp' })
  expires_at!: Date;
}
