import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SubscriptionsService } from '../services/subscriptions.service';
import { Request } from 'express';
import { AuthUser } from '@app-types/authUser.type';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';

@ApiTags('Subscriptions')
@ApiBearerAuth()
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly service: SubscriptionsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('change-plan')
  async changePlan(
    @Req() req: Request,
    @Body('planPriceId') planPriceId: string,
  ) {
    const authUser = req.user as AuthUser;
    return this.service.changePlan(authUser.userId, planPriceId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('cancel')
  async cancel(@Req() req: Request) {
    const authUser = req.user as AuthUser;
    return this.service.cancelSubscription(authUser.userId);
  }
}
