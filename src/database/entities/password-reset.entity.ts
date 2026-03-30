import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from './user.entity';
import { BaseEntity } from './base.entity';

@Entity('password_resets')
@Index(['user_id', 'used'])
export class PasswordReset extends BaseEntity {
  @Index()
  @Column()
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', nullable: true })
  token_hash!: string | null;

  @Index()
  @Column({ type: 'timestamp' })
  expires_at!: Date;

  @Column({ default: false })
  used!: boolean;

  // Optional metadata (recommended)
  @Column({ nullable: true })
  ip_address!: string;

  @Column({ nullable: true })
  user_agent!: string;
}
