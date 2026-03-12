import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';
import { vehicles, trips, fuelLogs, maintenanceRecords, vehicleAssignments } from '../../../database/schema';
import { eq, sum, count, desc, inArray, asc } from 'drizzle-orm';
import { FastifyReply } from 'fastify';
import { ExportUtils } from 'src/common/utils/export.utils';

@Injectable()
export class FleetReportsService {
  constructor(private readonly database: DatabaseService) {}

  async getStats() {
    const data = await this.database.db.select().from(vehicles);
    const total = data.length;
    const available = data.filter((v) => v.status === 'active' && !v.currentDriverName).length;
    const assigned = data.filter((v) => !!v.currentDriverName).length;

    const counts = data.reduce((acc: any, v) => {
      acc[v.type] = (acc[v.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byType = Object.entries(counts).map(([name, count]) => ({ name, count }));

    return { totalVehicles: total, availableVehicles: available, assignedVehicles: assigned, byType };
  }

  async getUtilization() {
    const data = await this.database.db.query.trips.findMany({
      with: { vehicle: true },
      orderBy: [desc(trips.tripDate)],
      limit: 100,
    });
    return data.map((t) => ({
      vehicleName: t.vehicle?.vehicleName,
      registrationNumber: t.vehicle?.registrationNumber,
      destination: t.destination,
      totalKm: Number(t.totalKm || 0),
      date: t.tripDate,
    }));
  }

  async getFuelConsumption() {
    const logs = await this.database.db
      .select({
        vehicleId: fuelLogs.vehicleId,
        totalLiters: sum(fuelLogs.quantityLiters),
        totalCost: sum(fuelLogs.totalCost),
      })
      .from(fuelLogs)
      .groupBy(fuelLogs.vehicleId);

    const vehicleIds = logs.map(l => l.vehicleId);
    if (vehicleIds.length === 0) return [];

    const data = await this.database.db.select({
      id: vehicles.id,
      vehicleName: vehicles.vehicleName,
      registrationNumber: vehicles.registrationNumber,
    }).from(vehicles).where(inArray(vehicles.id, vehicleIds));

    const vehicleMap = new Map(data.map(v => [v.id, v]));

    return logs.map(l => ({
      vehicleName: vehicleMap.get(l.vehicleId)?.vehicleName,
      registrationNumber: vehicleMap.get(l.vehicleId)?.registrationNumber,
      totalLiters: Number(l.totalLiters || 0),
      totalCost: Number(l.totalCost || 0),
    }));
  }

  async getMaintenanceCosts() {
    const logs = await this.database.db
      .select({
        vehicleId: maintenanceRecords.vehicleId,
        totalCost: sum(maintenanceRecords.costPkr),
        count: count(maintenanceRecords.id),
      })
      .from(maintenanceRecords)
      .groupBy(maintenanceRecords.vehicleId);

    const vehicleIds = logs.map(l => l.vehicleId);
    if (vehicleIds.length === 0) return [];

    const data = await this.database.db.select({
      id: vehicles.id,
      vehicleName: vehicles.vehicleName,
      registrationNumber: vehicles.registrationNumber,
    }).from(vehicles).where(inArray(vehicles.id, vehicleIds));

    const vehicleMap = new Map(data.map(v => [v.id, v]));

    return logs.map(l => ({
      vehicleName: vehicleMap.get(l.vehicleId)?.vehicleName,
      registrationNumber: vehicleMap.get(l.vehicleId)?.registrationNumber,
      totalCost: Number(l.totalCost || 0),
      totalRecords: l.count,
    }));
  }

  async getFleetSummary() {
    const data = await this.database.db.query.vehicles.findMany({
      with: {
        trips: true,
        fuelLogs: true,
        maintenanceRecords: true,
        assignments: true,
      }
    });

    const fuelStats = await this.database.db
      .select({
        vehicleId: fuelLogs.vehicleId,
        totalCost: sum(fuelLogs.totalCost),
        totalLiters: sum(fuelLogs.quantityLiters),
      })
      .from(fuelLogs)
      .groupBy(fuelLogs.vehicleId);

    const maintenanceStats = await this.database.db
      .select({
        vehicleId: maintenanceRecords.vehicleId,
        totalCost: sum(maintenanceRecords.costPkr),
      })
      .from(maintenanceRecords)
      .groupBy(maintenanceRecords.vehicleId);

    const tripStats = await this.database.db
      .select({
        vehicleId: trips.vehicleId,
        totalKm: sum(trips.totalKm),
      })
      .from(trips)
      .groupBy(trips.vehicleId);

    const fuelMap = new Map(fuelStats.map(s => [s.vehicleId, s]));
    const maintMap = new Map(maintenanceStats.map(s => [s.vehicleId, s]));
    const tripMap = new Map(tripStats.map(s => [s.vehicleId, s]));

    return data.map(v => ({
      id: v.id,
      registrationNumber: v.registrationNumber,
      vehicleName: v.vehicleName,
      model: v.model,
      status: v.status,
      totalKm: Number(tripMap.get(v.id)?.totalKm || 0),
      totalFuelCost: Number(fuelMap.get(v.id)?.totalCost || 0),
      totalFuelLiters: Number(fuelMap.get(v.id)?.totalLiters || 0),
      totalMaintenanceCost: Number(maintMap.get(v.id)?.totalCost || 0),
      tripCount: v.trips.length,
      fuelCount: v.fuelLogs.length,
      maintenanceCount: v.maintenanceRecords.length,
      assignmentCount: v.assignments.length,
    }));
  }

  async getVehicleFullReport(id: string) {
    return this.database.db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
      with: {
        trips: { orderBy: [desc(trips.tripDate)] },
        fuelLogs: { orderBy: [desc(fuelLogs.date)] },
        maintenanceRecords: { orderBy: [desc(maintenanceRecords.maintenanceDate)] },
        assignments: { orderBy: [desc(vehicleAssignments.assignmentDate)] },
      }
    });
  }

  async exportData(type: string, format: 'csv' | 'excel' | 'pdf', reply: FastifyReply) {
    let data: any[] = [];
    let cols: { header: string; key: string; width?: number }[] = [];
    let title = '';

    switch (type) {
      case 'vehicles':
        data = await this.database.db.select().from(vehicles).orderBy(asc(vehicles.registrationNumber));
        title = 'Vehicle Fleet Registry';
        cols = [
          { header: 'Reg #',            key: 'registrationNumber', width: 18 },
          { header: 'Vehicle Name',     key: 'vehicleName',        width: 25 },
          { header: 'Make',             key: 'make',               width: 14 },
          { header: 'Model',            key: 'model',              width: 14 },
          { header: 'Year',             key: 'year',               width: 8 },
          { header: 'Type',             key: 'type',               width: 14 },
          { header: 'Fuel Type',        key: 'fuelType',           width: 12 },
          { header: 'Status',           key: 'status',             width: 14 },
          { header: 'Odometer (km)',    key: 'currentOdometerKm',  width: 15 },
          { header: 'Driver',           key: 'currentDriverName',  width: 20 },
          { header: 'Site',             key: 'assignedSite',       width: 20 },
          { header: 'Ins. Expiry',      key: 'insuranceExpiry',    width: 14 },
          { header: 'Reg. Expiry',      key: 'registrationExpiry', width: 14 },
        ];
        break;

      case 'trips':
        const tripsData = await this.database.db.query.trips.findMany({ 
          with: { vehicle: true }, 
          orderBy: [desc(trips.tripDate)] 
        });
        data = tripsData.map((t) => ({
          tripDate: t.tripDate,
          regNo: t.vehicle?.registrationNumber ?? '',
          vehicleName: t.vehicle?.vehicleName ?? '',
          destination: t.destination,
          purposeOfVisit: t.purposeOfVisit ?? '',
          driverName: t.driverName ?? '',
          meterOut: t.meterOut,
          meterIn: t.meterIn ?? '',
          totalKm: t.totalKm ?? '',
          fuelAllottedLiters: t.fuelAllottedLiters ?? '',
          fuelCostPkr: t.fuelCostPkr ?? '',
          status: t.status,
        }));
        title = 'Vehicle Trip Logs';
        cols = [
          { header: 'Date',         key: 'tripDate',           width: 14 },
          { header: 'Reg #',        key: 'regNo',              width: 18 },
          { header: 'Vehicle',      key: 'vehicleName',        width: 24 },
          { header: 'Destination',  key: 'destination',        width: 24 },
          { header: 'Purpose',      key: 'purposeOfVisit',     width: 20 },
          { header: 'Driver',       key: 'driverName',         width: 20 },
          { header: 'Meter Out',    key: 'meterOut',           width: 12 },
          { header: 'Meter In',     key: 'meterIn',            width: 12 },
          { header: 'Total KM',     key: 'totalKm',            width: 12 },
          { header: 'Fuel (L)',     key: 'fuelAllottedLiters', width: 10 },
          { header: 'Fuel Cost',    key: 'fuelCostPkr',        width: 12 },
          { header: 'Status',       key: 'status',             width: 12 },
        ];
        break;

      case 'fuel':
        const fuelData = await this.database.db.query.fuelLogs.findMany({ 
          with: { vehicle: true }, 
          orderBy: [desc(fuelLogs.date)] 
        });
        data = fuelData.map((f) => ({
          date: f.date,
          regNo: f.vehicle?.registrationNumber ?? '',
          vehicleName: f.vehicle?.vehicleName ?? '',
          quantityLiters: f.quantityLiters,
          ratePerLiter: f.ratePerLiter,
          totalCost: f.totalCost,
          odometerReading: f.odometerReading,
          stationName: f.stationName ?? '',
          paymentMethod: f.paymentMethod,
        }));
        title = 'Fuel Consumption Log';
        cols = [
          { header: 'Date',          key: 'date',             width: 14 },
          { header: 'Reg #',         key: 'regNo',            width: 18 },
          { header: 'Vehicle',       key: 'vehicleName',      width: 24 },
          { header: 'Qty (L)',       key: 'quantityLiters',   width: 10 },
          { header: 'Rate (PKR/L)',  key: 'ratePerLiter',     width: 14 },
          { header: 'Total (PKR)',   key: 'totalCost',        width: 14 },
          { header: 'Odometer',      key: 'odometerReading',  width: 12 },
          { header: 'Station',       key: 'stationName',      width: 22 },
          { header: 'Payment',       key: 'paymentMethod',    width: 12 },
        ];
        break;

      case 'maintenance':
        const maintData = await this.database.db.query.maintenanceRecords.findMany({ 
          with: { vehicle: true }, 
          orderBy: [desc(maintenanceRecords.maintenanceDate)] 
        });
        data = maintData.map((m) => ({
          maintenanceDate: m.maintenanceDate,
          regNo: m.vehicle?.registrationNumber ?? '',
          vehicleName: m.vehicle?.vehicleName ?? '',
          type: m.type,
          description: m.description ?? '',
          costPkr: m.costPkr,
          shopOrPerson: m.shopOrPerson ?? '',
          odometerAtMaintenanceKm: m.odometerAtMaintenanceKm,
          nextServiceOdometerKm: m.nextServiceOdometerKm ?? '',
          nextServiceDueDate: m.nextServiceDueDate ?? '',
          maintenanceBy: m.maintenanceBy,
        }));
        title = 'Maintenance Records';
        cols = [
          { header: 'Date',            key: 'maintenanceDate',          width: 14 },
          { header: 'Reg #',           key: 'regNo',                    width: 18 },
          { header: 'Vehicle',         key: 'vehicleName',              width: 24 },
          { header: 'Type',            key: 'type',                     width: 16 },
          { header: 'Description',     key: 'description',              width: 30 },
          { header: 'Cost (PKR)',      key: 'costPkr',                  width: 14 },
          { header: 'Shop / Person',   key: 'shopOrPerson',             width: 20 },
          { header: 'Odometer',        key: 'odometerAtMaintenanceKm',  width: 12 },
          { header: 'Next Odometer',   key: 'nextServiceOdometerKm',    width: 14 },
          { header: 'Next Due Date',   key: 'nextServiceDueDate',       width: 14 },
          { header: 'Serviced By',     key: 'maintenanceBy',            width: 14 },
        ];
        break;

      case 'assignments':
        const assignData = await this.database.db.query.vehicleAssignments.findMany({ 
          with: { vehicle: true }, 
          orderBy: [desc(vehicleAssignments.assignmentDate)] 
        });
        data = assignData.map((a) => ({
          assignmentDate: a.assignmentDate,
          regNo: a.vehicle?.registrationNumber ?? '',
          vehicleName: a.vehicle?.vehicleName ?? '',
          assignedTo: a.assignedTo,
          assignedBy: a.assignedBy,
          returnDate: a.returnDate ?? '',
          purpose: a.purpose ?? '',
          status: a.status,
        }));
        title = 'Vehicle Assignments';
        cols = [
          { header: 'Date',        key: 'assignmentDate', width: 14 },
          { header: 'Reg #',       key: 'regNo',          width: 18 },
          { header: 'Vehicle',     key: 'vehicleName',    width: 24 },
          { header: 'Assigned To', key: 'assignedTo',     width: 22 },
          { header: 'Assigned By', key: 'assignedBy',     width: 22 },
          { header: 'Return Date', key: 'returnDate',     width: 14 },
          { header: 'Purpose',     key: 'purpose',        width: 30 },
          { header: 'Status',      key: 'status',         width: 12 },
        ];
        break;

      default:
        reply.status(400).send({ message: `Unknown export type: ${type}` });
        return;
    }

    const filename = `PEL_Fleet_${type}_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'excel') {
      return ExportUtils.toExcel(reply, filename, data, cols);
    } else if (format === 'pdf') {
      return ExportUtils.toPdf(reply, filename, title, data, cols);
    } else {
      return ExportUtils.toCsv(reply, filename, data);
    }
  }
}
