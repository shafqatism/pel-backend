import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber, IsUrl } from 'class-validator';

export class CreateAttachmentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: ['image', 'document'] })
  @IsEnum(['image', 'document'])
  type: 'image' | 'document';

  @ApiProperty()
  @IsUrl()
  fileUrl: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  fileName?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  fileSize?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  mimeType?: string;
}
