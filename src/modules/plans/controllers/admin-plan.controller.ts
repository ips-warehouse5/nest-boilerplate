import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PlansService } from '../services/plans.service';
import { CreatePlanDto } from '../dto/create-plan.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { ROLES } from '@common/constants/constants';
import { CreatePlanPriceDto } from '../dto/create-plan-price.dto';
import { RolesGuard } from '@common/guards/roles.guard';

@ApiTags('Admin Plans')
@ApiBearerAuth()
@Controller({
  path: 'admin/plans',
  version: '1',
})
export class AdminPlanController {
  constructor(private readonly plansService: PlansService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create plan and Stripe product' })
  async createPlan(@Body() dto: CreatePlanDto) {
    return this.plansService.createPlan(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @Get()
  @ApiOperation({ summary: 'List all plans' })
  async getPlans() {
    return this.plansService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.ADMIN)
  @Post(':id/prices')
  @ApiOperation({ summary: 'Create price for plan (creates Stripe price)' })
  async createPrice(@Param('id') id: string, @Body() dto: CreatePlanPriceDto) {
    return this.plansService.createPrice(id, dto);
  }
}
