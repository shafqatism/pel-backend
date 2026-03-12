import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as schema from '../../database/schema';
import { eq, and } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';
import { CreateUserDto, UpdateUserDto } from './dto';

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  async findAll() {
    return this.database.db.query.users.findMany({
      with: {
        roleDetail: true,
      },
      columns: {
        password: false,
      },
    });
  }

  async findOne(id: string) {
    const user = await this.database.db.query.users.findFirst({
      where: eq(schema.users.id, id),
      with: {
        roleDetail: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = user;
    return result;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.database.db.query.users.findFirst({
      where: eq(schema.users.email, dto.email),
    });
    if (existing) throw new ConflictException('Email already registered');

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const [user] = await this.database.db.insert(schema.users).values({
      ...dto,
      password: hashedPassword,
    } as any).returning();

    return this.findOne(user.id);
  }

  async update(id: string, dto: UpdateUserDto) {
    const existing = await this.findOne(id);
    
    const updateData: any = { ...dto, updatedAt: new Date() };
    if (dto.password) {
      updateData.password = await bcrypt.hash(dto.password, 10);
    }

    await this.database.db.update(schema.users)
      .set(updateData)
      .where(eq(schema.users.id, id));

    return this.findOne(id);
  }

  async delete(id: string) {
    await this.findOne(id);
    await this.database.db.delete(schema.users).where(eq(schema.users.id, id));
    return { message: 'User deleted successfully' };
  }
}
