import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq, and } from 'drizzle-orm';
import { CreateRoleDto } from './dto/create-role.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class RolesService {
  constructor(
    private database: DatabaseService,
  ) {}

  private get db(): NodePgDatabase<typeof schema> {
    return this.database.db;
  }

  async findAll() {
    return this.db.query.roles.findMany({
      with: {
        permissions: true,
      },
    });
  }

  async findOne(id: string) {
    const role = await this.db.query.roles.findFirst({
      where: eq(schema.roles.id, id),
      with: {
        permissions: true,
      },
    });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async create(dto: CreateRoleDto) {
    const { permissions, ...roleData } = dto;
    
    return await this.db.transaction(async (tx) => {
      const [newRole] = await tx.insert(schema.roles).values(roleData).returning();
      
      if (permissions && permissions.length > 0) {
        await tx.insert(schema.permissions).values(
          permissions.map(p => ({
            roleId: newRole.id,
            module: p.module,
            action: p.action,
          }))
        );
      }
      
      return this.findOne(newRole.id);
    });
  }

  async update(id: string, dto: CreateRoleDto) {
    const { permissions, ...roleData } = dto;
    
    await this.findOne(id); // Check existence

    return await this.db.transaction(async (tx) => {
      await tx.update(schema.roles).set({ ...roleData, updatedAt: new Date() }).where(eq(schema.roles.id, id));
      
      if (permissions) {
        // Delete old permissions and insert new ones
        await tx.delete(schema.permissions).where(eq(schema.permissions.roleId, id));
        if (permissions.length > 0) {
          await tx.insert(schema.permissions).values(
            permissions.map(p => ({
              roleId: id,
              module: p.module,
              action: p.action,
            }))
          );
        }
      }
      
      return this.findOne(id);
    });
  }

  async delete(id: string) {
    await this.findOne(id);
    await this.db.delete(schema.roles).where(eq(schema.roles.id, id));
    return { message: 'Role deleted successfully' };
  }

  async getModules() {
    const modulesPath = path.join(process.cwd(), 'src', 'modules');
    try {
      return fs.readdirSync(modulesPath).filter((file: string) => 
        fs.statSync(path.join(modulesPath, file)).isDirectory()
      );
    } catch (e) {
      return [
        'dashboard', 'hr', 'fleet', 'finance', 'hse', 'sites', 
        'projects', 'companies', 'documents', 'food', 'land-rental', 
        'settings', 'roles'
      ];
    }
  }
}
