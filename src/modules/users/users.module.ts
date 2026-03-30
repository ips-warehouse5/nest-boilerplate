import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@database/entities/user.entity';
import { Role } from '@database/entities/role.entity';
import { UsersController } from './users.controller';
import { MailModule } from '@modules/mail/mail.module';
import { FilesService } from '@modules/files/files.service';
import { StripeModule } from '@modules/stripe/stripe.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, Role]), MailModule, StripeModule],
  providers: [UsersService, FilesService],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
