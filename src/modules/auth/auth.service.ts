import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../database/database.service';
import { eq } from 'drizzle-orm';
import * as schema from '../../database/schema';
import { users } from '../../database/schema';
import { LoginDto, RegisterDto } from './dto';

import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.database.db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });
    if (existing) throw new ConflictException('Email already registered');

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const [user] = await this.database.db.insert(users).values({
      ...dto,
      password: hashedPassword,
      employeeId: dto.employeeId,
    } as any).returning();

    return this.login({ email: user.email, password: dto.password });
  }

  async login(dto: LoginDto) {
    const user = await this.database.db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // NEW: Fetch permissions if user has a roleId
    let permissions: any[] = [];
    if (user.roleId) {
      const roleWithPerms = await this.database.db.query.roles.findFirst({
        where: eq(schema.roles.id, user.roleId),
        with: {
          permissions: true,
        },
      });
      if (roleWithPerms) {
        permissions = roleWithPerms.permissions;
      }
    }

    const payload = { 
      sub: user.id, 
      email: user.email, 
      role: user.role,
      roleId: user.roleId 
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        employeeId: (user as any).employeeId,
        role: user.role,
        roleId: user.roleId,
        permissions: permissions.map(p => ({ module: p.module, action: p.action })),
      },
    };
  }
}
