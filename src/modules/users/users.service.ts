import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import * as bcrypt from 'bcrypt';

import { User } from '@database/entities/user.entity';
import { Role } from '@database/entities/role.entity';
import { QueryDto } from '@common/dto/query.dto';
import {
  buildPagination,
  PaginationResult,
} from '@common/utils/pagination.util';
import { MailService } from '@modules/mail/mail.service';
import { MailTemplate } from '@common/constants/mail.constants';
import { RegisterDto } from '@modules/auth/dto/register.dto';
import * as path from 'path';
import { PROFILE_IMAGE_PUBLIC_PATH } from '@common/constants/constants';
import { FilesService } from '@modules/files/files.service';
import { StripeService } from '@modules/stripe/stripe.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,

    private readonly mailService: MailService,

    private readonly filesService: FilesService,

    private readonly stripeService: StripeService,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      relations: ['role'],
    });
  }

  async findExistUserById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['role'],
    });
  }

  async createUser(data: RegisterDto): Promise<User> {
    const role = await this.roleRepository.findOne({
      where: { name: 'user' },
    });

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: role!,
      language: data.language,
    });

    const stripeCustomerId = await this.stripeService.createCustomer(
      user.email,
      user.name,
    );

    user.stripeCustomerId = stripeCustomerId;

    const userDetails = await this.userRepository.save(user);

    await this.mailService.send({
      to: data.email,
      subjectKey: 'mail.welcome_subject',
      template: MailTemplate.WELCOME,
      context: { name: data.name },
      language: data.language,
    });

    return userDetails;
  }

  async findAll(query: QueryDto): Promise<PaginationResult<User>> {
    const [users, count] = await this.userRepository.findAndCount({
      skip: (query.page! - 1) * query.limit!,
      take: query.limit,
      order: { [query.sortBy!]: query.order },
      relations: [Role.name.toLocaleLowerCase()],
    });
    return buildPagination(users, count, query.page!, query.limit!);
  }

  async updateProfileImage(userId: string, filename: string): Promise<User> {
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.profile_image) {
      this.filesService.removeProfileImage(user.profile_image);
    }

    user.profile_image = path.join(PROFILE_IMAGE_PUBLIC_PATH, filename);
    return this.userRepository.save(user);
  }
}
