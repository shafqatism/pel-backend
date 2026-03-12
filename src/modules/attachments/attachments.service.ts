import { Injectable } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import * as schema from '../../database/schema';
import { CreateAttachmentDto } from './dto/create-attachment.dto';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async saveAttachments(entityType: string, entityId: string, attachments: CreateAttachmentDto[]) {
    // 1. Delete existing attachments for this entity to perform a full sync
    // Or we could intelligently diff, but sync is easier for now as per user request
    await this.database.db.delete(schema.attachments)
      .where(
        and(
          eq(schema.attachments.entityType, entityType),
          eq(schema.attachments.entityId, entityId)
        )
      );

    if (attachments && attachments.length > 0) {
      const toInsert = attachments.map(a => ({
        ...a,
        entityType,
        entityId,
      }));
      await this.database.db.insert(schema.attachments).values(toInsert);
    }
  }

  async findByEntity(entityType: string, entityId: string) {
    return this.database.db.select()
      .from(schema.attachments)
      .where(
        and(
          eq(schema.attachments.entityType, entityType),
          eq(schema.attachments.entityId, entityId)
        )
      );
  }

  async remove(id: string) {
    return this.database.db.delete(schema.attachments).where(eq(schema.attachments.id, id));
  }
}
