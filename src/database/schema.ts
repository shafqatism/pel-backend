import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  date,
  numeric,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

// Note: Column types match Prisma's generated schema in PostgreSQL.
// Prisma IDs were TEXT (mapped to @id @default(uuid())).
// We use $defaultFn(() => uuidv4()) to ensure IDs are generated on the client side if not provided,
// making them optional in Drizzle's New(Entity) types.

export const roles = pgTable('roles', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  roleId: text('roleId').notNull().references(() => roles.id, { onDelete: 'cascade' }),
  module: varchar('module', { length: 100 }).notNull(),
  action: varchar('action', { length: 50 }).notNull(),
}, (table) => ({
  roleModuleActionUnique: uniqueIndex('role_module_action_unique').on(table.roleId, table.module, table.action),
}));

export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: text('password').notNull(),
  fullName: varchar('fullName', { length: 255 }),
  employeeId: text('employeeId').references(() => employees.id),
  role: varchar('role', { length: 50 }).notNull().default('user'),
  roleId: text('roleId').references(() => roles.id),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settings = pgTable('settings', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  companyName: varchar('companyName', { length: 255 }).notNull().default('Petroleum Exploration Limited'),
  currency: varchar('currency', { length: 10 }).notNull().default('PKR'),
  unitSystem: varchar('unitSystem', { length: 20 }).notNull().default('metric'),
  maintenanceIntervalKm: integer('maintenanceIntervalKm').notNull().default(5000),
  systemEmail: varchar('systemEmail', { length: 255 }).notNull().default('admin@pelexploration.com.pk'),
  logoUrl: text('logoUrl'),
  brandingColors: jsonb('brandingColors'),
  enableNotifications: boolean('enableNotifications').notNull().default(true),
  r2AccountId: varchar('r2AccountId', { length: 255 }),
  r2AccessKeyId: varchar('r2AccessKeyId', { length: 255 }),
  r2SecretAccessKey: varchar('r2SecretAccessKey', { length: 255 }),
  r2BucketName: varchar('r2BucketName', { length: 255 }),
  r2PublicCustomDomain: varchar('r2PublicCustomDomain', { length: 512 }),
  customPresets: jsonb('customPresets'),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Dropdown Options ─────────────────────────────────────────────────────────
export const dropdownOptions = pgTable('dropdown_options', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  category: varchar('category', { length: 100 }).notNull(),
  label: varchar('label', { length: 255 }).notNull(),
  value: varchar('value', { length: 255 }).notNull(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
}, (table) => ({
  categoryValueUnique: uniqueIndex('dropdown_options_category_value_key').on(table.category, table.value),
}));

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export const vehicles = pgTable('vehicles', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  registrationNumber: varchar('registrationNumber', { length: 100 }).notNull().unique(),
  vehicleName: varchar('vehicleName', { length: 255 }).notNull(),
  make: varchar('make', { length: 100 }),
  model: varchar('model', { length: 100 }),
  year: integer('year'),
  color: varchar('color', { length: 50 }),
  chassisNumber: varchar('chassisNumber', { length: 100 }),
  engineNumber: varchar('engineNumber', { length: 100 }),
  type: varchar('type', { length: 50 }).notNull().default('sedan'),
  fuelType: varchar('fuelType', { length: 30 }).notNull().default('petrol'),
  ownershipStatus: varchar('ownershipStatus', { length: 50 }).notNull().default('company_owned'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  assignedSite: varchar('assignedSite', { length: 255 }),
  assignedDepartment: varchar('assignedDepartment', { length: 255 }),
  currentDriverName: varchar('currentDriverName', { length: 255 }),
  currentOdometerKm: numeric('currentOdometerKm', { precision: 12, scale: 2 }).notNull().default('0'),
  maintenanceIntervalKm: integer('maintenanceIntervalKm').notNull().default(5000),
  maintenanceIntervalDays: integer('maintenanceIntervalDays').notNull().default(180),
  insuranceExpiry: date('insuranceExpiry'),
  registrationExpiry: date('registrationExpiry'),
  fitnessExpiry: date('fitnessExpiry'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Trips ────────────────────────────────────────────────────────────────────
export const trips = pgTable('trips', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  vehicleId: text('vehicleId').notNull().references(() => vehicles.id, { onDelete: 'cascade' }),
  destination: varchar('destination', { length: 255 }).notNull(),
  purposeOfVisit: text('purposeOfVisit'),
  tripDate: date('tripDate').notNull(),
  meterOut: numeric('meterOut', { precision: 12, scale: 2 }).notNull(),
  meterIn: numeric('meterIn', { precision: 12, scale: 2 }),
  totalKm: numeric('totalKm', { precision: 12, scale: 2 }),
  timeOut: timestamp('timeOut'),
  timeIn: timestamp('timeIn'),
  driverName: varchar('driverName', { length: 255 }),
  alternativeDriverName: varchar('alternativeDriverName', { length: 255 }),
  personTravelList: text('personTravelList').array().default([]),
  fuelAllottedLiters: numeric('fuelAllottedLiters', { precision: 12, scale: 2 }).notNull().default('0'),
  fuelCostPkr: numeric('fuelCostPkr', { precision: 12, scale: 2 }).notNull().default('0'),
  status: varchar('status', { length: 30 }).notNull().default('in_progress'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, (table) => ({
  vehicleIdx: index('trips_vehicle_id_idx').on(table.vehicleId),
}));

// ─── Fuel Logs ────────────────────────────────────────────────────────────────
export const fuelLogs = pgTable('fuel_logs', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  vehicleId: text('vehicleId').notNull().references(() => vehicles.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  quantityLiters: numeric('quantityLiters', { precision: 10, scale: 2 }).notNull(),
  ratePerLiter: numeric('ratePerLiter', { precision: 10, scale: 2 }).notNull(),
  totalCost: numeric('totalCost', { precision: 12, scale: 2 }).notNull(),
  odometerReading: numeric('odometerReading', { precision: 12, scale: 2 }).notNull(),
  stationName: varchar('stationName', { length: 255 }),
  paymentMethod: varchar('paymentMethod', { length: 50 }).notNull().default('cash'),
  receiptUrl: text('receiptUrl'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, (table) => ({
  vehicleIdx: index('fuel_logs_vehicle_id_idx').on(table.vehicleId),
}));

// ─── Maintenance Records ──────────────────────────────────────────────────────
export const maintenanceRecords = pgTable('maintenance_records', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  vehicleId: text('vehicleId').notNull().references(() => vehicles.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 100 }).notNull().default('routine_check'),
  description: text('description'),
  maintenanceDate: date('maintenanceDate').notNull(),
  costPkr: numeric('costPkr', { precision: 12, scale: 2 }).notNull(),
  shopOrPerson: varchar('shopOrPerson', { length: 255 }),
  odometerAtMaintenanceKm: numeric('odometerAtMaintenanceKm', { precision: 12, scale: 2 }).notNull().default('0'),
  nextServiceOdometerKm: numeric('nextServiceOdometerKm', { precision: 12, scale: 2 }),
  nextServiceDueDate: date('nextServiceDueDate'),
  maintenanceBy: varchar('maintenanceBy', { length: 50 }).notNull().default('internal'),
  documentUrls: text('documentUrls').array().default([]),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, (table) => ({
  vehicleIdx: index('maintenance_records_vehicle_id_idx').on(table.vehicleId),
}));

// ─── Vehicle Assignments ──────────────────────────────────────────────────────
export const vehicleAssignments = pgTable('vehicle_assignments', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  vehicleId: text('vehicleId').notNull().references(() => vehicles.id, { onDelete: 'cascade' }),
  assignedTo: varchar('assignedTo', { length: 255 }).notNull(),
  assignedBy: varchar('assignedBy', { length: 255 }).notNull(),
  assignmentDate: date('assignmentDate').notNull(),
  returnDate: date('returnDate'),
  purpose: text('purpose'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
}, (table) => ({
  vehicleIdx: index('vehicle_assignments_vehicle_id_idx').on(table.vehicleId),
}));

// ─── Employees ────────────────────────────────────────────────────────────────
export const employees = pgTable('employees', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  fullName: varchar('fullName', { length: 255 }).notNull(),
  fatherName: varchar('fatherName', { length: 255 }),
  cnic: varchar('cnic', { length: 20 }).unique(),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  designation: varchar('designation', { length: 255 }).notNull(),
  department: varchar('department', { length: 255 }).notNull(),
  clientEmpCode: varchar('clientEmpCode', { length: 100 }),
  peopleEmpCode: varchar('peopleEmpCode', { length: 100 }),
  birthDate: date('birthDate'),
  joiningDate: date('joiningDate'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  basicSalary: numeric('basicSalary', { precision: 12, scale: 2 }).notNull().default('0'),
  bankAccountNumber: varchar('bankAccountNumber', { length: 100 }),
  bankName: varchar('bankName', { length: 255 }),
  profilePhotoUrl: text('profilePhotoUrl'),
  emergencyContactName: varchar('emergencyContactName', { length: 255 }),
  emergencyContactPhone: varchar('emergencyContactPhone', { length: 50 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendance = pgTable('attendance', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  employeeId: text('employeeId').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  checkIn: timestamp('checkIn'),
  checkOut: timestamp('checkOut'),
  overtimeIn: timestamp('overtimeIn'),
  overtimeOut: timestamp('overtimeOut'),
  checkInLocation: text('checkInLocation'),
  checkOutLocation: text('checkOutLocation'),
  overtimeInLocation: text('overtimeInLocation'),
  overtimeOutLocation: text('overtimeOutLocation'),
  checkInPhoto: text('checkInPhoto'),
  checkOutPhoto: text('checkOutPhoto'),
  overtimeInPhoto: text('overtimeInPhoto'),
  overtimeOutPhoto: text('overtimeOutPhoto'),
  status: varchar('status', { length: 30 }).notNull().default('present'),
  notes: text('notes'),
  site: varchar('site', { length: 255 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
});

// ─── Expenses ─────────────────────────────────────────────────────────────────
export const expenses = pgTable('expenses', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }).notNull(),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  dateIncurred: date('dateIncurred').notNull(),
  status: varchar('status', { length: 30 }).notNull().default('pending'),
  approvedBy: varchar('approvedBy', { length: 255 }),
  remarks: text('remarks'),
  receiptUrl: text('receiptUrl'),
  site: varchar('site', { length: 255 }),
  department: varchar('department', { length: 255 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── HSE Incidents ────────────────────────────────────────────────────────────
export const hseIncidents = pgTable('hse_incidents', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  incidentDate: date('incidentDate').notNull(),
  location: varchar('location', { length: 255 }).notNull(),
  severity: varchar('severity', { length: 30 }).notNull().default('low'),
  reportedBy: varchar('reportedBy', { length: 255 }).notNull(),
  status: varchar('status', { length: 30 }).notNull().default('open'),
  correctiveAction: text('correctiveAction'),
  site: varchar('site', { length: 255 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Safety Audits ────────────────────────────────────────────────────────────
export const hseAudits = pgTable('hse_audits', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  auditTitle: varchar('auditTitle', { length: 255 }).notNull(),
  auditDate: date('auditDate').notNull(),
  auditorName: varchar('auditorName', { length: 255 }).notNull(),
  site: varchar('site', { length: 255 }),
  score: integer('score').notNull().default(0),
  observations: text('observations'),
  findings: varchar('findings', { length: 50 }).notNull().default('compliant'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── HSE Drills ───────────────────────────────────────────────────────────────
export const hseDrills = pgTable('hse_drills', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  drillType: varchar('drillType', { length: 100 }).notNull(),
  drillDate: date('drillDate').notNull(),
  location: varchar('location', { length: 255 }).notNull(),
  participantsCount: integer('participantsCount').notNull().default(0),
  durationMinutes: integer('durationMinutes'),
  outcome: text('outcome'),
  supervisor: varchar('supervisor', { length: 255 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Project Sites ────────────────────────────────────────────────────────────
export const projectSites = pgTable('project_sites', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  siteName: varchar('siteName', { length: 255 }).notNull(),
  location: varchar('location', { length: 255 }),
  district: varchar('district', { length: 100 }),
  province: varchar('province', { length: 100 }),
  coordinates: varchar('coordinates', { length: 100 }),
  phase: varchar('phase', { length: 50 }).notNull().default('exploration'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  siteInCharge: varchar('siteInCharge', { length: 255 }),
  contactPhone: varchar('contactPhone', { length: 50 }),
  startDate: date('startDate'),
  siteCreatedDate: timestamp('siteCreatedDate').defaultNow().notNull(),
  description: text('description'),
  projectId: text('projectId').references(() => projects.id),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Site Field Officers (History) ──────────────────────────────────────────
export const siteFieldOfficers = pgTable('site_field_officers', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  siteId: text('siteId').notNull().references(() => projectSites.id, { onDelete: 'cascade' }),
  employeeId: text('employeeId').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  assignedAt: timestamp('assignedAt').defaultNow().notNull(),
  unassignedAt: timestamp('unassignedAt'),
  status: varchar('status', { length: 30 }).notNull().default('active'), // 'active', 'previous'
}, (table) => ({
  siteIdx: index('site_field_officers_site_id_idx').on(table.siteId),
  employeeIdx: index('site_field_officers_employee_id_idx').on(table.employeeId),
}));

// ─── Documents ────────────────────────────────────────────────────────────────
export const documents = pgTable('documents', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }).notNull(),
  fileUrl: text('fileUrl').notNull(),
  fileType: varchar('fileType', { length: 50 }),
  fileSize: integer('fileSize'),
  uploadedBy: varchar('uploadedBy', { length: 255 }),
  department: varchar('department', { length: 255 }),
  site: varchar('site', { length: 255 }),
  tags: text('tags').array().default([]),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Food & Mess ──────────────────────────────────────────────────────────────
export const foodMess = pgTable('food_mess', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  date: date('date').notNull(),
  mealType: varchar('mealType', { length: 50 }).notNull(),
  headCount: integer('headCount').notNull().default(0),
  menuItems: text('menuItems'),
  costPerHead: numeric('costPerHead', { precision: 10, scale: 2 }).notNull().default('0'),
  totalCost: numeric('totalCost', { precision: 12, scale: 2 }).notNull().default('0'),
  site: varchar('site', { length: 255 }),
  rating: numeric('rating', { precision: 3, scale: 2 }),
  remarks: text('remarks'),
  preparedBy: varchar('preparedBy', { length: 255 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Land Rentals ─────────────────────────────────────────────────────────────
export const landRentals = pgTable('land_rentals', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  landOwnerName: varchar('landOwnerName', { length: 255 }).notNull(),
  landOwnerCnic: varchar('landOwnerCnic', { length: 20 }),
  cnicExpiryDate: date('cnicExpiryDate'),
  landOwnerPhone: varchar('landOwnerPhone', { length: 50 }),
  location: varchar('location', { length: 255 }).notNull(),
  district: varchar('district', { length: 100 }),
  province: varchar('province', { length: 100 }),
  areaAcres: numeric('areaAcres', { precision: 10, scale: 2 }),
  yearlyRent: numeric('yearlyRent', { precision: 12, scale: 2 }).notNull(),
  leaseStartDate: date('leaseStartDate').notNull(),
  leaseEndDate: date('leaseEndDate'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  purpose: text('purpose'),
  agreementDocUrl: text('agreementDocUrl'),
  siteId: text('siteId').references(() => projectSites.id),
  site: varchar('site', { length: 255 }), // Keeping for legacy
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Companies ────────────────────────────────────────────────────────────────
export const companies = pgTable('companies', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  name: varchar('name', { length: 255 }).notNull(),
  registrationNumber: varchar('registrationNumber', { length: 100 }).unique(),
  taxId: varchar('taxId', { length: 100 }).unique(),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  country: varchar('country', { length: 100 }).default('Pakistan'),
  website: varchar('website', { length: 512 }),
  contactPerson: varchar('contactPerson', { length: 255 }),
  industry: varchar('industry', { length: 100 }).default('Energy'),
  category: varchar('category', { length: 50 }).notNull().default('vendor'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  logoUrl: text('logoUrl'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Attachments ─────────────────────────────────────────────────────────────
export const attachments = pgTable('attachments', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  entityType: varchar('entityType', { length: 50 }).notNull(), // e.g., 'vehicle', 'employee', 'trip', 'expense'
  entityId: text('entityId').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  type: varchar('type', { length: 30 }).notNull().default('document'), // 'image', 'document'
  fileUrl: text('fileUrl').notNull(),
  fileName: varchar('fileName', { length: 255 }),
  fileSize: integer('fileSize'),
  mimeType: varchar('mimeType', { length: 100 }),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
}, (table) => ({
  entityIdx: index('attachments_entity_idx').on(table.entityType, table.entityId),
}));

// ─── Projects / Blocks ────────────────────────────────────────────────────────
export const projects = pgTable('projects', {
  id: text('id').primaryKey().$defaultFn(() => uuidv4()),
  name: varchar('name', { length: 255 }).notNull(),
  startDate: date('startDate'),
  endDate: date('endDate'),
  description: text('description'),
  status: varchar('status', { length: 30 }).notNull().default('active'),
  companyId: text('companyId').references(() => companies.id),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────
export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  trips: many(trips),
  fuelLogs: many(fuelLogs),
  maintenanceRecords: many(maintenanceRecords),
  assignments: many(vehicleAssignments),
}));

export const tripsRelations = relations(trips, ({ one }) => ({
  vehicle: one(vehicles, { fields: [trips.vehicleId], references: [vehicles.id] }),
}));

export const fuelLogsRelations = relations(fuelLogs, ({ one }) => ({
  vehicle: one(vehicles, { fields: [fuelLogs.vehicleId], references: [vehicles.id] }),
}));

export const maintenanceRecordsRelations = relations(maintenanceRecords, ({ one }) => ({
  vehicle: one(vehicles, { fields: [maintenanceRecords.vehicleId], references: [vehicles.id] }),
}));

export const vehicleAssignmentsRelations = relations(vehicleAssignments, ({ one }) => ({
  vehicle: one(vehicles, { fields: [vehicleAssignments.vehicleId], references: [vehicles.id] }),
}));

export const employeesRelations = relations(employees, ({ many }) => ({
  attendanceRecords: many(attendance),
  siteAssignments: many(siteFieldOfficers),
}));

export const projectSitesRelations = relations(projectSites, ({ one, many }) => ({
  fieldOfficers: many(siteFieldOfficers),
  project: one(projects, { fields: [projectSites.projectId], references: [projects.id] }),
  landRentals: many(landRentals),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  company: one(companies, { fields: [projects.companyId], references: [companies.id] }),
  sites: many(projectSites),
}));

export const companiesRelations = relations(companies, ({ many }) => ({
  projects: many(projects),
}));

export const landRentalsRelations = relations(landRentals, ({ one }) => ({
  site: one(projectSites, { fields: [landRentals.siteId], references: [projectSites.id] }),
}));

export const siteFieldOfficersRelations = relations(siteFieldOfficers, ({ one }) => ({
  site: one(projectSites, { fields: [siteFieldOfficers.siteId], references: [projectSites.id] }),
  employee: one(employees, { fields: [siteFieldOfficers.employeeId], references: [employees.id] }),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(employees, { fields: [attendance.employeeId], references: [employees.id] }),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  permissions: many(permissions),
  users: many(users),
}));

export const permissionsRelations = relations(permissions, ({ one }) => ({
  role: one(roles, { fields: [permissions.roleId], references: [roles.id] }),
}));

export const usersRelations = relations(users, ({ one }) => ({
  roleDetail: one(roles, { fields: [users.roleId], references: [roles.id] }),
}));

// ─── Type Exports ─────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;

export type Permission = typeof permissions.$inferSelect;
export type NewPermission = typeof permissions.$inferInsert;

export type Settings = typeof settings.$inferSelect;
export type NewSettings = typeof settings.$inferInsert;

export type DropdownOption = typeof dropdownOptions.$inferSelect;

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;

export type Trip = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;

export type FuelLog = typeof fuelLogs.$inferSelect;
export type NewFuelLog = typeof fuelLogs.$inferInsert;

export type MaintenanceRecord = typeof maintenanceRecords.$inferSelect;
export type NewMaintenanceRecord = typeof maintenanceRecords.$inferInsert;

export type VehicleAssignment = typeof vehicleAssignments.$inferSelect;
export type NewVehicleAssignment = typeof vehicleAssignments.$inferInsert;

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;

export type Attendance = typeof attendance.$inferSelect;
export type NewAttendance = typeof attendance.$inferInsert;

export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;

export type HseIncident = typeof hseIncidents.$inferSelect;
export type HseAudit = typeof hseAudits.$inferSelect;
export type HseDrill = typeof hseDrills.$inferSelect;

export type ProjectSite = typeof projectSites.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type FoodMess = typeof foodMess.$inferSelect;
export type LandRental = typeof landRentals.$inferSelect;
export type Company = typeof companies.$inferSelect;

export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;

export type SiteFieldOfficer = typeof siteFieldOfficers.$inferSelect;
export type NewSiteFieldOfficer = typeof siteFieldOfficers.$inferInsert;

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
