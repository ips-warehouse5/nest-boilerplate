import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PlanType } from '@app-types/enums/plan-type.enum';

export class CreatePlanDto {
  @ApiProperty({
    example: 'Pro Plan',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    example: 'Access to all premium features',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    enum: PlanType,
    example: PlanType.SUBSCRIPTION,
  })
  @IsEnum(PlanType)
  type!: PlanType;
}
