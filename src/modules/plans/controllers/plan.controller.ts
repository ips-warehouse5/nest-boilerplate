import { Controller, Get, Param } from '@nestjs/common';
import { PlansService } from '../services/plans.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Plans')
@Controller({
  path: 'plans',
  version: '1',
})
export class PlanController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  @ApiOperation({ summary: 'Get all active plans with prices' })
  async getPlans() {
    return this.plansService.getActivePlans();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get plan details with pricing options' })
  async getPlanById(@Param('id') id: string) {
    return this.plansService.getPlanById(id);
  }
}
