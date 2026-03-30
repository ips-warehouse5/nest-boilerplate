import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { PaymentsService } from '../services/payments.service';
import { CreateCheckoutSessionDto } from '../dto/create-checkout-session.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '@app-types/authUser.type';
import { Request } from 'express';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller({
  path: 'payments',
  version: '1',
})
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  @ApiOperation({ summary: 'Create Stripe checkout session' })
  async checkout(@Req() req: Request, @Body() dto: CreateCheckoutSessionDto) {
    const authUser = req.user as AuthUser;
    return this.paymentsService.createCheckoutSession(authUser, dto);
  }

  @Get('success')
  @ApiOperation({ summary: 'Handle successful checkout redirect' })
  handleSuccess() {
    return {
      message: 'Payment successful! You can close this page.',
    };
  }

  @Get('cancel')
  @ApiOperation({ summary: 'Handle canceled checkout redirect' })
  handleCancel() {
    return {
      message: 'Payment canceled. You can close this page.',
    };
  }
}
