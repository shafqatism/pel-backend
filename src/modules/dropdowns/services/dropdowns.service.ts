import { Injectable, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { dropdownOptions } from '../../../database/schema';
import { eq, asc } from 'drizzle-orm';

@Injectable()
export class DropdownsService {
  constructor(private readonly database: DatabaseService) {}

  async findAll(category: string) {
    return this.database.db.select().from(dropdownOptions)
      .where(eq(dropdownOptions.category, category))
      .orderBy(asc(dropdownOptions.label));
  }

  async create(category: string, data: { label: string; value: string }) {
    try {
      const [option] = await this.database.db.insert(dropdownOptions).values({
        category,
        label: data.label,
        value: data.value,
      }).returning();
      return option;
    } catch (error) {
      // Postgres unique violation code is 23505
      if (error.code === '23505') {
        throw new ConflictException('Option already exists for this category');
      }
      throw error;
    }
  }

  async delete(id: string) {
    const [deleted] = await this.database.db.delete(dropdownOptions)
      .where(eq(dropdownOptions.id, id))
      .returning();
    return deleted;
  }
}
