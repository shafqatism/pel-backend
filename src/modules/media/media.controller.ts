import { Controller, Post, Req, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FastifyRequest } from 'fastify';
import { MediaService } from './media.service';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly svc: MediaService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload file with modular organization' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        module: {
          type: 'string',
          description: 'Module name (e.g. hr, fleet, sites)',
          default: 'media',
        },
      },
    },
  })
  async upload(@Req() req: FastifyRequest) {
    console.log('--- Incoming Upload Request ---');
    if (!(req as any).isMultipart()) {
      console.log('Error: Not a multipart request');
      throw new BadRequestException('Expected multipart/form-data');
    }

    const data = await (req as any).file();
    if (!data) {
      console.log('Error: No file data found in request');
      throw new BadRequestException('No file uploaded');
    }

    // Extract module name from fields if provided
    const module = (data.fields?.module as any)?.value || 'media';
    console.log(`Uploading file: ${data.filename}, Module: ${module}, Mime: ${data.mimetype}`);

    const result = await this.svc.saveFile(data, module);
    console.log('Upload successful:', result.url);
    return result;
  }
}
