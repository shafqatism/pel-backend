import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { 
  vehicles, 
  trips, 
  maintenanceRecords, 
  vehicleAssignments, 
  fuelLogs 
} from '../../../database/schema';
import { eq, or, ilike, and, desc, asc, sql, count, gte } from 'drizzle-orm';
import { CreateVehicleDto, UpdateVehicleDto, VehicleQueryDto } from '../dto';
import { PaginatedResponseDto } from '../../../common/dto';
import { AttachmentsService } from '../../attachments/attachments.service';

@Injectable()
export class VehiclesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly attachmentsSvc: AttachmentsService,
  ) {}

  // ─── CREATE ───
  async create(dto: CreateVehicleDto) {
    const existing = await this.database.db.query.vehicles.findFirst({
      where: eq(vehicles.registrationNumber, dto.registrationNumber),
    });
    
    if (existing) {
      throw new ConflictException(
        `Vehicle "${dto.registrationNumber}" already exists`,
      );
    }
    
    const { attachments: attachmentDtos, ...vehicleData } = dto;

    const [vehicle] = await this.database.db.insert(vehicles).values({
      ...vehicleData,
      currentOdometerKm: dto.currentOdometerKm ? dto.currentOdometerKm.toString() : '0',
      maintenanceIntervalKm: dto.maintenanceIntervalKm ? Number(dto.maintenanceIntervalKm) : 5000,
      maintenanceIntervalDays: dto.maintenanceIntervalDays ? Number(dto.maintenanceIntervalDays) : 180,
      year: dto.year ? Number(dto.year) : null,
    } as any).returning();
    
    if (attachmentDtos && attachmentDtos.length > 0) {
      await this.attachmentsSvc.saveAttachments('vehicle', vehicle.id, attachmentDtos);
    }

    return {
      ...vehicle,
      currentOdometerKm: Number(vehicle.currentOdometerKm),
    };
  }

  // ─── BULK CREATE ───
  async createBulk(dtos: CreateVehicleDto[]) {
    if (!dtos || dtos.length === 0) return { count: 0 };
    const values = dtos.map(dto => ({
      ...dto,
      currentOdometerKm: dto.currentOdometerKm ? dto.currentOdometerKm.toString() : '0',
      maintenanceIntervalKm: dto.maintenanceIntervalKm ? Number(dto.maintenanceIntervalKm) : 5000,
      maintenanceIntervalDays: dto.maintenanceIntervalDays ? Number(dto.maintenanceIntervalDays) : 180,
      year: dto.year ? Number(dto.year) : null,
      attachments: undefined
    }));
    
    let insertedCount = 0;
    for (let i = 0; i < values.length; i += 50) {
      const chunk = values.slice(i, i + 50);
      try {
        const result = await this.database.db.insert(vehicles).values(chunk as any).onConflictDoNothing({ target: vehicles.registrationNumber }).returning();
        insertedCount += result.length;
      } catch (e) {
      }
    }
    return { count: insertedCount };
  }

  // ─── FIND ALL ───
  async findAll(query: VehicleQueryDto) {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      type,
      fuelType,
      ownershipStatus,
      status,
      assignedSite,
    } = query;

    const whereConditions = [];
    if (search) {
      whereConditions.push(
        or(
          ilike(vehicles.registrationNumber, `%${search}%`),
          ilike(vehicles.vehicleName, `%${search}%`),
          ilike(vehicles.make, `%${search}%`),
          ilike(vehicles.model, `%${search}%`),
          ilike(vehicles.chassisNumber, `%${search}%`)
        )
      );
    }

    if (type) whereConditions.push(eq(vehicles.type, type));
    if (fuelType) whereConditions.push(eq(vehicles.fuelType, fuelType));
    if (ownershipStatus) whereConditions.push(eq(vehicles.ownershipStatus, ownershipStatus));
    if (status) whereConditions.push(eq(vehicles.status, status));
    if (assignedSite) whereConditions.push(ilike(vehicles.assignedSite, `%${assignedSite}%`));

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    const allowed = [
      'createdAt',
      'updatedAt',
      'registrationNumber',
      'vehicleName',
      'type',
      'model',
      'status',
      'currentOdometerKm',
    ];
    const colName = allowed.includes(sortBy) ? sortBy : 'createdAt';
    const orderBy = sortOrder.toLowerCase() === 'asc' ? asc((vehicles as any)[colName]) : desc((vehicles as any)[colName]);

    const [data, totalResult] = await Promise.all([
      this.database.db.query.vehicles.findMany({
        where: whereClause,
        limit: Number(limit),
        offset: (Number(page) - 1) * Number(limit),
        orderBy: [orderBy],
      }),
      this.database.db.select({ count: count() }).from(vehicles).where(whereClause),
    ]);

    const total = totalResult[0]?.count || 0;

    const convertedData = data.map(vehicle => ({
      ...vehicle,
      currentOdometerKm: Number(vehicle.currentOdometerKm),
    }));

    return new PaginatedResponseDto(convertedData as any, total, Number(page), Number(limit));
  }

  // ─── FIND ONE ───
  async findOne(id: string) {
    const v = await this.database.db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
      with: {
        trips: true,
        maintenanceRecords: true,
        assignments: true,
        fuelLogs: true,
      },
    });
    
    if (!v) throw new NotFoundException(`Vehicle "${id}" not found`);
    
    const attachments = await this.attachmentsSvc.findByEntity('vehicle', id);

    return {
      ...v,
      currentOdometerKm: Number(v.currentOdometerKm),
      attachments,
    };
  }

  // ─── SUMMARY ───
  async getSummary() {
    const [
      totalResult, 
      activeResult, 
      inMaintResult, 
      inactiveResult, 
      types, 
      ownerships, 
      fuels
    ] = await Promise.all([
      this.database.db.select({ count: count() }).from(vehicles),
      this.database.db.select({ count: count() }).from(vehicles).where(eq(vehicles.status, 'active')),
      this.database.db.select({ count: count() }).from(vehicles).where(eq(vehicles.status, 'in_maintenance')),
      this.database.db.select({ count: count() }).from(vehicles).where(eq(vehicles.status, 'inactive')),
      this.database.db.select({ type: vehicles.type, count: count() }).from(vehicles).groupBy(vehicles.type),
      this.database.db.select({ ownershipStatus: vehicles.ownershipStatus, count: count() }).from(vehicles).groupBy(vehicles.ownershipStatus),
      this.database.db.select({ fuelType: vehicles.fuelType, count: count() }).from(vehicles).groupBy(vehicles.fuelType),
    ]);

    const byType: Record<string, number> = {};
    types.forEach(t => byType[t.type] = t.count);

    const byOwnership: Record<string, number> = {};
    ownerships.forEach(o => byOwnership[o.ownershipStatus] = o.count);

    const byFuel: Record<string, number> = {};
    fuels.forEach(f => byFuel[f.fuelType] = f.count);

    return { 
      total: totalResult[0].count, 
      active: activeResult[0].count, 
      inMaintenance: inMaintResult[0].count, 
      inactive: inactiveResult[0].count, 
      byType, 
      byOwnership, 
      byFuel 
    };
  }

  // ─── DROPDOWN ───
  async getDropdownList() {
    return this.database.db.select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      vehicleName: vehicles.vehicleName,
    }).from(vehicles).orderBy(asc(vehicles.vehicleName));
  }

  // ─── COMPLIANCE ───
  async getComplianceAlerts() {
    const today = new Date();
    const thirtyDays = new Date();
    thirtyDays.setDate(today.getDate() + 30);

    const data = await this.database.db.select().from(vehicles).orderBy(asc(vehicles.vehicleName));
    const alerts: any[] = [];

    for (const v of data) {
      const vAlerts: any[] = [];
      const check = (label: string, dateStr: string | null) => {
        if (!dateStr) return;
        const d = new Date(dateStr);
        if (d <= thirtyDays) {
          vAlerts.push({
            type: label,
            expiryDate: dateStr,
            status: d < today ? 'expired' : 'expiring',
            daysRemaining: Math.ceil((d.getTime() - today.getTime()) / 86400000),
          });
        }
      };
      check('Insurance', v.insuranceExpiry);
      check('Registration', v.registrationExpiry);
      check('Fitness', v.fitnessExpiry);

      if (vAlerts.length > 0) {
        alerts.push({
          vehicleId: v.id,
          registrationNumber: v.registrationNumber,
          vehicleName: v.vehicleName,
          alerts: vAlerts,
        });
      }
    }
    return alerts;
  }

  // ─── MAINTENANCE PREDICTIONS ───
  async getMaintenancePredictions() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // In Drizzle we can use subqueries or relation queries. 'with' is easier for 1 level.
    const data = await this.database.db.query.vehicles.findMany({
      with: {
        maintenanceRecords: {
          orderBy: [desc(maintenanceRecords.maintenanceDate)],
          limit: 1,
        },
        trips: {
          where: gte(trips.tripDate, thirtyDaysAgo.toISOString().split('T')[0]),
        }
      },
      orderBy: [asc(vehicles.vehicleName)],
    });

    const predictions: any[] = [];
    const now = new Date();

    for (const v of data) {
      const lastMaint = v.maintenanceRecords[0];

      const totalKm = v.trips.reduce((s, t) => s + Number(t.totalKm || 0), 0);
      const avgKmDay = totalKm / 30 || 1;

      const lastOdo = Number(lastMaint?.odometerAtMaintenanceKm || 0);
      const lastDate = lastMaint?.maintenanceDate ? new Date(lastMaint.maintenanceDate) : new Date(v.createdAt);

      const kmSince = Number(v.currentOdometerKm) - lastOdo;
      const kmLeft = (v.maintenanceIntervalKm || 5000) - kmSince;
      const daysByKm = Math.ceil(kmLeft / avgKmDay);

      const daysSince = Math.ceil((now.getTime() - lastDate.getTime()) / 86400000);
      const daysByTime = (v.maintenanceIntervalDays || 180) - daysSince;

      const final = Math.min(daysByKm, daysByTime);
      const predDate = new Date();
      predDate.setDate(predDate.getDate() + final);

      predictions.push({
        vehicleId: v.id,
        registrationNumber: v.registrationNumber,
        vehicleName: v.vehicleName,
        lastServiceDate: lastDate,
        lastServiceOdometer: lastOdo,
        currentOdometer: Number(v.currentOdometerKm),
        avgKmPerDay: Math.round(avgKmDay * 100) / 100,
        predictedServiceDate: predDate,
        daysRemaining: final,
        status: final <= 0 ? 'overdue' : final <= 15 ? 'urgent' : 'upcoming',
        basis: final === daysByKm ? 'mileage' : 'time',
      });
    }

    return predictions.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }

  // ─── UPDATE ───
  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.database.db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!vehicle) throw new NotFoundException(`Vehicle "${id}" not found`);

    if (dto.registrationNumber && dto.registrationNumber !== vehicle.registrationNumber) {
      const conflict = await this.database.db.query.vehicles.findFirst({
        where: eq(vehicles.registrationNumber, dto.registrationNumber),
      });
      if (conflict) throw new ConflictException(`Vehicle "${dto.registrationNumber}" already exists`);
    }

    const { attachments: attachmentDtos, ...rest } = dto;
    const updateData: any = { ...rest };
    const optionalFields = [
      'make', 'model', 'color', 'chassisNumber', 'engineNumber', 
      'assignedSite', 'assignedDepartment', 'currentDriverName',
      'insuranceExpiry', 'registrationExpiry', 'fitnessExpiry'
    ];

    optionalFields.forEach(field => {
      if (updateData[field] === '') {
        updateData[field] = null;
      }
    });
    
    if (dto.currentOdometerKm !== undefined) updateData.currentOdometerKm = dto.currentOdometerKm.toString();
    if (dto.maintenanceIntervalKm !== undefined) updateData.maintenanceIntervalKm = Number(dto.maintenanceIntervalKm);
    if (dto.maintenanceIntervalDays !== undefined) updateData.maintenanceIntervalDays = Number(dto.maintenanceIntervalDays);
    if (dto.year !== undefined) updateData.year = dto.year ? Number(dto.year) : null;

    const [updatedVehicle] = await this.database.db.update(vehicles)
      .set(updateData)
      .where(eq(vehicles.id, id))
      .returning();
    
    if (attachmentDtos) {
      await this.attachmentsSvc.saveAttachments('vehicle', id, attachmentDtos);
    }

    return {
      ...updatedVehicle,
      currentOdometerKm: Number(updatedVehicle.currentOdometerKm),
    };
  }

  // ─── DELETE ───
  async remove(id: string) {
    const v = await this.findOne(id);
    await this.database.db.delete(vehicles).where(eq(vehicles.id, id));
    return { message: `Vehicle "${v.vehicleName}" deleted` };
  }
}
