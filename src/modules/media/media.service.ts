import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MediaService {
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService) {
    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: this.config.get<string>('R2_ENDPOINT')!,
      credentials: {
        accessKeyId: this.config.get<string>('R2_ACCESS_KEY_ID')!,
        secretAccessKey: this.config.get<string>('R2_SECRET_ACCESS_KEY')!,
      },
    });
    this.bucketName = this.config.get<string>('R2_BUCKET_NAME')!;
    this.publicUrl = this.config.get<string>('R2_PUBLIC_URL')!;
  }

  async saveFile(file: any, module: string = 'media'): Promise<{ url: string; fileName: string; fileSize: number; mimeType: string }> {
    const originalName = file.filename;
    const sanitizedName = originalName.replace(/\s+/g, '-');
    const filename = `${uuidv4()}-${sanitizedName}`;
    
    // Modular folder structure
    const key = `uploads/${module}/${filename}`;

    const buffer = await file.toBuffer();
    const fileSize = buffer.length;

    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: buffer,
          ContentType: file.mimetype,
        }),
      );

      // Construct R2 public URL
      const url = `${this.publicUrl}/${key}`;

      return {
        url,
        fileName: originalName,
        fileSize: fileSize,
        mimeType: file.mimetype,
      };
    } catch (error) {
      console.error('R2 Upload Error:', error);
      throw new BadRequestException('Failed to upload file to Cloudflare R2');
    }
  }
}
