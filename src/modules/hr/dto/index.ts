import { IsString, IsOptional, IsNumber, IsDateString, IsEmail, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto';
import { CreateAttachmentDto } from '../../attachments/dto/create-attachment.dto';

export class CreateEmployeeDto {
  @ApiProperty() @IsString() fullName: string;
  @ApiPropertyOptional() @IsOptional() @IsString() fatherName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() cnic?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiProperty() @IsString() designation: string;
  @ApiProperty() @IsString() department: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientEmpCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() peopleEmpCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() birthDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() joiningDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() basicSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() bankAccountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() profilePhotoUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyContactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyContactPhone?: string;
  @ApiPropertyOptional({ type: [CreateAttachmentDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateAttachmentDto) attachments?: CreateAttachmentDto[];
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {}

export class EmployeeQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() department?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
}

export class CreateAttendanceDto {
  @ApiProperty() @IsString() employeeId: string;
  @ApiProperty() @IsDateString() date: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() checkIn?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() checkOut?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() overtimeIn?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() overtimeOut?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkInLocation?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkOutLocation?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() overtimeInLocation?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() overtimeOutLocation?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkInPhoto?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkOutPhoto?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() overtimeInPhoto?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() overtimeOutPhoto?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() site?: string;
  @ApiPropertyOptional({ type: [CreateAttachmentDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateAttachmentDto) attachments?: CreateAttachmentDto[];
}

export class AttendanceQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() employeeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() date?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
}
