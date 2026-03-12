import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { users, projectSites, employees, vehicles, dropdownOptions, companies, roles, permissions } from '../../database/schema';
import { eq, count } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeederService implements OnModuleInit {
  private readonly logger = new Logger(SeederService.name);

  constructor(private readonly database: DatabaseService) {}

  async onModuleInit() {
    await this.seed();
  }

  async seed() {
    this.logger.log('Starting Database Seeding...');

    // 1. Seed Roles & Admin User (Idempotent)
    let superAdminRole = await this.database.db.query.roles.findFirst({
      where: eq(roles.name, 'Super Admin'),
    });

    if (!superAdminRole) {
      const [newRole] = await this.database.db.insert(roles).values({
        name: 'Super Admin',
        description: 'Global system administrator with full access',
      }).returning();
      superAdminRole = newRole;
      this.logger.log('Super Admin role seeded');

      // Seed all permissions for Super Admin
      const modules = [
        'dashboard', 'hr', 'fleet', 'finance', 'hse', 'sites', 
        'projects', 'companies', 'documents', 'food', 'land-rental', 
        'settings', 'roles'
      ];
      const actions = ['read', 'create', 'update', 'delete'];
      const perms: any[] = [];
      modules.forEach(m => {
        actions.forEach(a => {
          perms.push({ roleId: superAdminRole!.id, module: m, action: a });
        });
      });
      await this.database.db.insert(permissions).values(perms);
      this.logger.log('Permissions for Super Admin seeded');
    }

    const existingAdmin = await this.database.db.query.users.findFirst({
      where: eq(users.email, 'admin@pelexploration.com.pk'),
    });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await this.database.db.insert(users).values({
        email: 'admin@pelexploration.com.pk',
        password: hashedPassword,
        fullName: 'System Administrator',
        role: 'admin',
        roleId: superAdminRole.id,
      });
      this.logger.log('Admin user seeded and linked to Super Admin role');
    } else {
      // Ensure existing admin has the roleId
      if (!existingAdmin.roleId) {
        await this.database.db.update(users)
          .set({ roleId: superAdminRole.id })
          .where(eq(users.id, existingAdmin.id));
        this.logger.log('Existing admin linked to Super Admin role');
      }
      this.logger.log('Admin user already exists');
    }

    // 2. Seed Project Sites (Conditional)
    const siteCountResult = await this.database.db.select({ count: count() }).from(projectSites);
    if (siteCountResult[0].count === 0) {
      await this.database.db.insert(projectSites).values([
        { siteName: 'Site Alpha - Kirthar', location: 'Sindh', phase: 'exploration', status: 'active' },
        { siteName: 'Site Beta - Potohar', location: 'Punjab', phase: 'drilling', status: 'active' },
      ]);
      this.logger.log('Project sites seeded');
    }

    // 3. Seed Employees (Conditional)
    const empCountResult = await this.database.db.select({ count: count() }).from(employees);
    if (empCountResult[0].count === 0) {
      await this.database.db.insert(employees).values([
        {
          fullName: 'Ahmed Khan',
          designation: 'Field Engineer',
          department: 'Operations',
          status: 'active',
          basicSalary: '85000',
        },
        {
          fullName: 'Sara Ali',
          designation: 'HSE Officer',
          department: 'Safety',
          status: 'active',
          basicSalary: '75000',
        }
      ]);
      this.logger.log('Employees seeded');
    }

    // 4. Seed Vehicles (Conditional)
    const vehicleCountResult = await this.database.db.select({ count: count() }).from(vehicles);
    if (vehicleCountResult[0].count === 0) {
      await this.database.db.insert(vehicles).values({
        registrationNumber: 'ABC-123',
        vehicleName: 'Toyota Hilux 4x4',
        make: 'Toyota',
        model: 'Hilux',
        year: 2022,
        type: 'truck',
        fuelType: 'diesel',
        status: 'active',
        assignedSite: 'Site Alpha - Kirthar',
        currentOdometerKm: '15000',
      });
      this.logger.log('Vehicles seeded');
    }

    // 5. Seed Dropdown Options (Idempotent)
    const options = [
      // Fleet Defaults
      { category: 'maintenance_type', label: 'Oil Change', value: 'oil_change' },
      { category: 'maintenance_type', label: 'Tire Rotation', value: 'tire_rotation' },
      { category: 'maintenance_type', label: 'Brake Service', value: 'brake_service' },
      { category: 'maintenance_type', label: 'Engine Tune-up', value: 'engine_tuneup' },
      { category: 'maintenance_vendor', label: 'Internal Workshop', value: 'internal' },
      { category: 'maintenance_vendor', label: 'Toyota Authorized Service', value: 'toyota_service' },
      { category: 'payment_method', label: 'Cash', value: 'cash' },
      { category: 'payment_method', label: 'Fuel Card', value: 'fuel_card' },
      { category: 'payment_method', label: 'Credit Account', value: 'credit' },
      { category: 'vehicle_type', label: 'SUV', value: 'suv' },
      { category: 'vehicle_type', label: 'Pickup 4x4', value: 'pickup' },
      { category: 'vehicle_type', label: 'Sedan', value: 'sedan' },
      { category: 'vehicle_type', label: 'Truck', value: 'truck' },
      { category: 'fuel_type', label: 'Petrol', value: 'petrol' },
      { category: 'fuel_type', label: 'Diesel', value: 'diesel' },
      { category: 'vehicle_ownership', label: 'Company Owned', value: 'company_owned' },
      { category: 'vehicle_ownership', label: 'Leased', value: 'leased' },
      { category: 'vehicle_status', label: 'Active', value: 'active' },
      { category: 'vehicle_status', label: 'In Maintenance', value: 'in_maintenance' },
      { category: 'trip_status', label: 'Active', value: 'active' },
      { category: 'trip_status', label: 'Completed', value: 'completed' },
      
      // HSE Defaults
      { category: 'incident_severity', label: 'Low', value: 'low' },
      { category: 'incident_severity', label: 'Medium', value: 'medium' },
      { category: 'incident_severity', label: 'High', value: 'high' },
      { category: 'incident_severity', label: 'Critical', value: 'critical' },
      { category: 'audit_finding', label: 'Compliant', value: 'compliant' },
      { category: 'audit_finding', label: 'Minor Non-Conformance', value: 'minor_nc' },
      { category: 'audit_finding', label: 'Major Non-Conformance', value: 'major_nc' },
      { category: 'hse_drill_type', label: 'Fire Drill', value: 'fire_drill' },
      { category: 'hse_drill_type', label: 'Oil Spill Response', value: 'spill_response' },
      { category: 'hse_drill_type', label: 'Emergency Evacuation', value: 'evacuation' },

      // HR Defaults
      { category: 'hr_department', label: 'Operations', value: 'operations' },
      { category: 'hr_department', label: 'Finance', value: 'finance' },
      { category: 'hr_department', label: 'HSE', value: 'hse' },
      { category: 'hr_department', label: 'Human Resources', value: 'hr' },
      { category: 'hr_designation', label: 'Project Manager', value: 'project_manager' },
      { category: 'hr_designation', label: 'HSE Officer', value: 'hse_officer' },
      { category: 'hr_designation', label: 'Field Engineer', value: 'field_engineer' },
      { category: 'hr_designation', label: 'Senior Geologist', value: 'senior_geologist' },

      // Site Defaults
      { category: 'site_phase', label: 'Exploration', value: 'exploration' },
      { category: 'site_phase', label: 'Drilling', value: 'drilling' },
      { category: 'site_phase', label: 'Production', value: 'production' },
      { category: 'site_status', label: 'Active', value: 'active' },
      { category: 'site_status', label: 'Inactive', value: 'inactive' },

      // Finance Defaults
      { category: 'expense_category', label: 'Fuel', value: 'fuel' },
      { category: 'expense_category', label: 'Maintenance', value: 'maintenance' },
      { category: 'expense_category', label: 'Utilities', value: 'utilities' },
      { category: 'expense_category', label: 'Site Supplies', value: 'supplies' },
      { category: 'expense_category', label: 'General Admin', value: 'general' },

      // Company Defaults
      { category: 'company_category', label: 'Vendor', value: 'vendor' },
      { category: 'company_category', label: 'Client', value: 'client' },
      { category: 'company_category', label: 'Partner', value: 'partner' },
      { category: 'company_status', label: 'Active', value: 'active' },
      { category: 'company_status', label: 'Inactive', value: 'inactive' },
    ];

    for (const opt of options) {
      await this.database.db.insert(dropdownOptions)
        .values(opt)
        .onConflictDoNothing({ target: [dropdownOptions.category, dropdownOptions.value] });
    }
    this.logger.log('Dropdown options ensured');

    // 6. Seed Companies (Conditional)
    const companyCountResult = await this.database.db.select({ count: count() }).from(companies);
    if (companyCountResult[0].count === 0) {
      await this.database.db.insert(companies).values([
        {
          name: 'Petroleum Logistics Services',
          registrationNumber: 'PLS-9922',
          taxId: 'NTN-882211-1',
          email: 'info@pls-logistics.com',
          phone: '+92 21 3456789',
          address: 'Plot 42, Harbour Road',
          city: 'Karachi',
          category: 'vendor',
          contactPerson: 'Zubair Ahmed',
          industry: 'Logistics',
        },
        {
          name: 'Safety First Equipments',
          registrationNumber: 'SFE-4411',
          taxId: 'NTN-773322-2',
          email: 'sales@safetyfirst.com.pk',
          phone: '+92 42 111222333',
          address: 'Industrial Estate Phase 2',
          city: 'Lahore',
          category: 'vendor',
          contactPerson: 'M. Ali',
          industry: 'Safety',
        },
        {
          name: 'Global Energy Partners',
          email: 'partners@gep.com',
          category: 'partner',
          city: 'Islamabad',
          contactPerson: 'Jennifer Scott',
          industry: 'Consulting',
        }
      ]);
      this.logger.log('Companies seeded');
    }

    this.logger.log('Database Seeding Completed!');
  }
}
