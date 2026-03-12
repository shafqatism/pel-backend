import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, RequiredPermission } from './permissions.decorator';
import { DatabaseService } from '../../database/database.service';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq, and } from 'drizzle-orm';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private database: DatabaseService,
  ) {}

  private get db(): NodePgDatabase<typeof schema> {
    return this.database.db;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<RequiredPermission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      console.log('--- Permissions Guard: No user in request ---');
      return false;
    }

    // Super-admin bypass (role string)
    if (user.role === 'admin') {
      console.log('--- Permissions Guard: Bypass for admin role string ---');
      return true;
    }

    if (!user.roleId) {
      console.log('--- Permissions Guard: User has no roleId ---');
      throw new ForbiddenException('User has no role assigned');
    }

    // Fetch user permissions AND role details
    const roleWithPermissions = await this.db.query.roles.findFirst({
      where: eq(schema.roles.id, user.roleId),
      with: {
        permissions: true,
      }
    });

    if (!roleWithPermissions) {
      console.log('--- Permissions Guard: Role not found in DB for roleId:', user.roleId);
      throw new ForbiddenException('Valid role not found');
    }

    // Name-based bypass (Super Admin role)
    if (roleWithPermissions.name === 'Super Admin') {
      console.log('--- Permissions Guard: Bypass for "Super Admin" role name ---');
      return true;
    }

    const userPermissions = roleWithPermissions.permissions;
    const hasPermission = requiredPermissions.every(req => 
      userPermissions.some(up => up.module === req.module && up.action === req.action)
    );

    if (!hasPermission) {
      console.log('--- Permissions Guard: Access denied for user', user.userId);
      console.log('Required:', requiredPermissions);
      console.log('Available:', userPermissions);
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
