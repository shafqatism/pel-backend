import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class PermissionDto {
  @ApiProperty() @IsString() module: string;
  @ApiProperty() @IsString() action: string;
}

export class CreateRoleDto {
  @ApiProperty() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ type: [PermissionDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => PermissionDto) permissions?: PermissionDto[];
}
