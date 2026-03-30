import { Column, Entity, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Role } from './role.entity';
import { Exclude } from 'class-transformer';
import { Session } from './session.entity';

@Entity('users')
export class User extends BaseEntity {
  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  @Exclude({ toPlainOnly: true })
  password!: string;

  @Column({ default: 'en' })
  language!: string;

  @ManyToOne(() => Role)
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  @OneToMany(() => Session, (session) => session.user)
  sessions!: Session[];

  @Column({ nullable: true })
  profile_image?: string;

  @Column({ nullable: true, unique: true })
  stripeCustomerId?: string;

  @Column({ type: 'int', default: 0 })
  token_version!: number;
}
