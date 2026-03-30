import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { BillingInterval } from '@app-types/enums/billing-interval.enum';

export class CreatePlanPriceDto {
  @ApiProperty({
    example: 20,
    description: 'Price amount in major currency unit',
  })
  @IsNumber()
  amount!: number;

  @ApiProperty({
    example: 'usd',
  })
  @IsString()
  currency!: string;

  @ApiProperty({
    enum: BillingInterval,
  })
  @IsEnum(BillingInterval)
  interval!: BillingInterval;

  @ApiProperty({
    example: true,
    required: false,
    description: 'Allow quantity purchase',
  })
  @IsOptional()
  quantityEnabled?: boolean;
}
