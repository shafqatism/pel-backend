import { Injectable, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { settings } from '../../../database/schema';
import { eq, count } from 'drizzle-orm';
import { UpdateSettingsDto } from '../dto/update-settings.dto';

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(private readonly database: DatabaseService) {}

  async onModuleInit() {
    const totalResult = await this.database.db.select({ count: count() }).from(settings);
    if (totalResult[0].count === 0) {
      await this.database.db.insert(settings).values({
        companyName: 'Petroleum Exploration Limited',
        currency: 'PKR',
        unitSystem: 'metric',
        maintenanceIntervalKm: 5000,
        systemEmail: 'admin@pelexploration.com.pk',
        brandingColors: {
          primary: '#d97706',
          primaryForeground: '#ffffff',
          secondary: '#1f2937',
          secondaryForeground: '#ffffff',
          accent: '#fbbf24',
          accentForeground: '#000000',
          success: '#10b981',
          successForeground: '#ffffff',
          warning: '#f59e0b',
          warningForeground: '#ffffff',
          destructive: '#ef4444',
          destructiveForeground: '#ffffff',
          background: '#ffffff',
          foreground: '#09090b',
          card: '#ffffff',
          cardForeground: '#09090b',
          popover: '#ffffff',
          popoverForeground: '#09090b',
          border: '#e4e4e7',
          input: '#e4e4e7',
          ring: '#d97706',
          sidebar: '#1f2937',
          sidebarForeground: '#a1a1aa',
          sidebarAccent: '#d97706',
          sidebarAccentForeground: '#ffffff',
        },
        enableNotifications: true,
      });
    }
  }

  async getSettings() {
    const data = await this.database.db.select().from(settings).limit(1);
    const s = data[0];
    if (!s) return null;

    // Merge with defaults to ensure all keys exist for the dynamic theme
    const defaults = {
      primary: '#d97706',
      primaryForeground: '#ffffff',
      secondary: '#1f2937',
      secondaryForeground: '#ffffff',
      accent: '#fbbf24',
      accentForeground: '#000000',
      success: '#10b981',
      successForeground: '#ffffff',
      warning: '#f59e0b',
      warningForeground: '#ffffff',
      destructive: '#ef4444',
      destructiveForeground: '#ffffff',
      background: '#ffffff',
      foreground: '#09090b',
      card: '#ffffff',
      cardForeground: '#09090b',
      popover: '#ffffff',
      popoverForeground: '#09090b',
      border: '#e4e4e7',
      input: '#e4e4e7',
      ring: '#d97706',
      sidebar: '#1f2937',
      sidebarForeground: '#a1a1aa',
      sidebarAccent: '#d97706',
      sidebarAccentForeground: '#ffffff',
    };

    return {
      ...s,
      brandingColors: {
        ...defaults,
        ...(s.brandingColors as object || {}),
      },
    };
  }

  async getPublicSettings() {
    const s = await this.getSettings();
    if (!s) return null;
    return {
      companyName: s.companyName,
      logoUrl: s.logoUrl,
    };
  }

  async updateSettings(dto: UpdateSettingsDto) {
    const s = await this.getSettings();
    if (!s) {
      throw new Error('Settings not found');
    }
    const [updated] = await this.database.db.update(settings)
      .set(dto as any)
      .where(eq(settings.id, s.id))
      .returning();
    return updated;
  }
}
