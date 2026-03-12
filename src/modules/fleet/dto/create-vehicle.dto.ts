import { IsString, IsOptional, IsNumber, IsDateString, IsIn, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateAttachmentDto } from '../../attachments/dto/create-attachment.dto';

export class CreateVehicleDto {
  @ApiProperty({ example: 'LEA-1234' })
  @IsString()
  registrationNumber: string;

  @ApiProperty({ example: 'Toyota Hilux - Site Alpha' })
  @IsString()
  vehicleName: string;

  @ApiPropertyOptional({ example: 'Toyota' })
  @IsOptional()
  @IsString()
  make?: string;

  @ApiPropertyOptional({ example: 'Hilux' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ example: 2024 })
  @IsOptional()
  @IsNumber()
  year?: number;

  @ApiPropertyOptional({ example: 'White' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  chassisNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  engineNumber?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'Vehicle category (e.g., sedan, suv, tractor, loader, ambulance)',
    default: 'sedan',
  })
  type?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'Fuel source',
    default: 'petrol',
  })
  fuelType?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'Ownership classification',
    default: 'company_owned',
  })
  ownershipStatus?: string;

  @ApiPropertyOptional({ enum: ['active', 'in_maintenance', 'inactive', 'decommissioned'] })
  @IsOptional()
  @IsIn(['active', 'in_maintenance', 'inactive', 'decommissioned'])
  status?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  assignedSite?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assignedDepartment?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional()
  currentDriverName?: string | null;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  currentOdometerKm?: number;

  @ApiPropertyOptional({ default: 5000 })
  @IsOptional()
  @IsNumber()
  maintenanceIntervalKm?: number;

  @ApiPropertyOptional({ default: 180 })
  @IsOptional()
  @IsNumber()
  maintenanceIntervalDays?: number;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  insuranceExpiry?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  registrationExpiry?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  fitnessExpiry?: string;
  @ApiPropertyOptional({ type: [CreateAttachmentDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAttachmentDto)
  attachments?: CreateAttachmentDto[];
}
