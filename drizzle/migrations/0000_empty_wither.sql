CREATE TABLE "attachments" (
	"id" text PRIMARY KEY NOT NULL,
	"entityType" varchar(50) NOT NULL,
	"entityId" text NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"type" varchar(30) DEFAULT 'document' NOT NULL,
	"fileUrl" text NOT NULL,
	"fileName" varchar(255),
	"fileSize" integer,
	"mimeType" varchar(100),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" text PRIMARY KEY NOT NULL,
	"employeeId" text NOT NULL,
	"date" date NOT NULL,
	"checkIn" timestamp,
	"checkOut" timestamp,
	"status" varchar(30) DEFAULT 'present' NOT NULL,
	"notes" text,
	"site" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"registrationNumber" varchar(100),
	"taxId" varchar(100),
	"email" varchar(255),
	"phone" varchar(50),
	"address" text,
	"city" varchar(100),
	"country" varchar(100) DEFAULT 'Pakistan',
	"website" varchar(512),
	"contactPerson" varchar(255),
	"industry" varchar(100) DEFAULT 'Energy',
	"category" varchar(50) DEFAULT 'vendor' NOT NULL,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"logoUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "companies_registrationNumber_unique" UNIQUE("registrationNumber"),
	CONSTRAINT "companies_taxId_unique" UNIQUE("taxId")
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"category" varchar(100) NOT NULL,
	"fileUrl" text NOT NULL,
	"fileType" varchar(50),
	"fileSize" integer,
	"uploadedBy" varchar(255),
	"department" varchar(255),
	"site" varchar(255),
	"tags" text[] DEFAULT '{}',
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dropdown_options" (
	"id" text PRIMARY KEY NOT NULL,
	"category" varchar(100) NOT NULL,
	"label" varchar(255) NOT NULL,
	"value" varchar(255) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employees" (
	"id" text PRIMARY KEY NOT NULL,
	"fullName" varchar(255) NOT NULL,
	"fatherName" varchar(255),
	"cnic" varchar(20),
	"phone" varchar(50),
	"email" varchar(255),
	"address" text,
	"designation" varchar(255) NOT NULL,
	"department" varchar(255) NOT NULL,
	"joiningDate" date,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"basicSalary" numeric(12, 2) DEFAULT '0' NOT NULL,
	"bankAccountNumber" varchar(100),
	"bankName" varchar(255),
	"profilePhotoUrl" text,
	"emergencyContactName" varchar(255),
	"emergencyContactPhone" varchar(50),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "employees_cnic_unique" UNIQUE("cnic")
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"category" varchar(100) NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"dateIncurred" date NOT NULL,
	"status" varchar(30) DEFAULT 'pending' NOT NULL,
	"approvedBy" varchar(255),
	"remarks" text,
	"receiptUrl" text,
	"site" varchar(255),
	"department" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "food_mess" (
	"id" text PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"mealType" varchar(50) NOT NULL,
	"headCount" integer DEFAULT 0 NOT NULL,
	"menuItems" text,
	"costPerHead" numeric(10, 2) DEFAULT '0' NOT NULL,
	"totalCost" numeric(12, 2) DEFAULT '0' NOT NULL,
	"site" varchar(255),
	"rating" numeric(3, 2),
	"remarks" text,
	"preparedBy" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fuel_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicleId" text NOT NULL,
	"date" date NOT NULL,
	"quantityLiters" numeric(10, 2) NOT NULL,
	"ratePerLiter" numeric(10, 2) NOT NULL,
	"totalCost" numeric(12, 2) NOT NULL,
	"odometerReading" numeric(12, 2) NOT NULL,
	"stationName" varchar(255),
	"paymentMethod" varchar(50) DEFAULT 'cash' NOT NULL,
	"receiptUrl" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hse_audits" (
	"id" text PRIMARY KEY NOT NULL,
	"auditTitle" varchar(255) NOT NULL,
	"auditDate" date NOT NULL,
	"auditorName" varchar(255) NOT NULL,
	"site" varchar(255),
	"score" integer DEFAULT 0 NOT NULL,
	"observations" text,
	"findings" varchar(50) DEFAULT 'compliant' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hse_drills" (
	"id" text PRIMARY KEY NOT NULL,
	"drillType" varchar(100) NOT NULL,
	"drillDate" date NOT NULL,
	"location" varchar(255) NOT NULL,
	"participantsCount" integer DEFAULT 0 NOT NULL,
	"durationMinutes" integer,
	"outcome" text,
	"supervisor" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hse_incidents" (
	"id" text PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"incidentDate" date NOT NULL,
	"location" varchar(255) NOT NULL,
	"severity" varchar(30) DEFAULT 'low' NOT NULL,
	"reportedBy" varchar(255) NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"correctiveAction" text,
	"site" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "land_rentals" (
	"id" text PRIMARY KEY NOT NULL,
	"landOwnerName" varchar(255) NOT NULL,
	"landOwnerCnic" varchar(20),
	"cnicExpiryDate" date,
	"landOwnerPhone" varchar(50),
	"location" varchar(255) NOT NULL,
	"district" varchar(100),
	"province" varchar(100),
	"areaAcres" numeric(10, 2),
	"yearlyRent" numeric(12, 2) NOT NULL,
	"leaseStartDate" date NOT NULL,
	"leaseEndDate" date,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"purpose" text,
	"agreementDocUrl" text,
	"siteId" text,
	"site" varchar(255),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_records" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicleId" text NOT NULL,
	"type" varchar(100) DEFAULT 'routine_check' NOT NULL,
	"description" text,
	"maintenanceDate" date NOT NULL,
	"costPkr" numeric(12, 2) NOT NULL,
	"shopOrPerson" varchar(255),
	"odometerAtMaintenanceKm" numeric(12, 2) DEFAULT '0' NOT NULL,
	"nextServiceOdometerKm" numeric(12, 2),
	"nextServiceDueDate" date,
	"maintenanceBy" varchar(50) DEFAULT 'internal' NOT NULL,
	"documentUrls" text[] DEFAULT '{}',
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" text PRIMARY KEY NOT NULL,
	"roleId" text NOT NULL,
	"module" varchar(100) NOT NULL,
	"action" varchar(50) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_sites" (
	"id" text PRIMARY KEY NOT NULL,
	"siteName" varchar(255) NOT NULL,
	"location" varchar(255),
	"district" varchar(100),
	"province" varchar(100),
	"coordinates" varchar(100),
	"phase" varchar(50) DEFAULT 'exploration' NOT NULL,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"siteInCharge" varchar(255),
	"contactPhone" varchar(50),
	"startDate" date,
	"siteCreatedDate" timestamp DEFAULT now() NOT NULL,
	"description" text,
	"projectId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"startDate" date,
	"endDate" date,
	"description" text,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"companyId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" text PRIMARY KEY NOT NULL,
	"companyName" varchar(255) DEFAULT 'Petroleum Exploration Limited' NOT NULL,
	"currency" varchar(10) DEFAULT 'PKR' NOT NULL,
	"unitSystem" varchar(20) DEFAULT 'metric' NOT NULL,
	"maintenanceIntervalKm" integer DEFAULT 5000 NOT NULL,
	"systemEmail" varchar(255) DEFAULT 'admin@pelexploration.com.pk' NOT NULL,
	"brandingColors" jsonb,
	"enableNotifications" boolean DEFAULT true NOT NULL,
	"r2AccountId" varchar(255),
	"r2AccessKeyId" varchar(255),
	"r2SecretAccessKey" varchar(255),
	"r2BucketName" varchar(255),
	"r2PublicCustomDomain" varchar(512),
	"customPresets" jsonb,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_field_officers" (
	"id" text PRIMARY KEY NOT NULL,
	"siteId" text NOT NULL,
	"employeeId" text NOT NULL,
	"assignedAt" timestamp DEFAULT now() NOT NULL,
	"unassignedAt" timestamp,
	"status" varchar(30) DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicleId" text NOT NULL,
	"destination" varchar(255) NOT NULL,
	"purposeOfVisit" text,
	"tripDate" date NOT NULL,
	"meterOut" numeric(12, 2) NOT NULL,
	"meterIn" numeric(12, 2),
	"totalKm" numeric(12, 2),
	"timeOut" timestamp,
	"timeIn" timestamp,
	"driverName" varchar(255),
	"alternativeDriverName" varchar(255),
	"personTravelList" text[] DEFAULT '{}',
	"fuelAllottedLiters" numeric(12, 2) DEFAULT '0' NOT NULL,
	"fuelCostPkr" numeric(12, 2) DEFAULT '0' NOT NULL,
	"status" varchar(30) DEFAULT 'in_progress' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" text NOT NULL,
	"fullName" varchar(255),
	"role" varchar(50) DEFAULT 'admin' NOT NULL,
	"roleId" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vehicle_assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicleId" text NOT NULL,
	"assignedTo" varchar(255) NOT NULL,
	"assignedBy" varchar(255) NOT NULL,
	"assignmentDate" date NOT NULL,
	"returnDate" date,
	"purpose" text,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" text PRIMARY KEY NOT NULL,
	"registrationNumber" varchar(100) NOT NULL,
	"vehicleName" varchar(255) NOT NULL,
	"make" varchar(100),
	"model" varchar(100),
	"year" integer,
	"color" varchar(50),
	"chassisNumber" varchar(100),
	"engineNumber" varchar(100),
	"type" varchar(50) DEFAULT 'sedan' NOT NULL,
	"fuelType" varchar(30) DEFAULT 'petrol' NOT NULL,
	"ownershipStatus" varchar(50) DEFAULT 'company_owned' NOT NULL,
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"assignedSite" varchar(255),
	"assignedDepartment" varchar(255),
	"currentDriverName" varchar(255),
	"currentOdometerKm" numeric(12, 2) DEFAULT '0' NOT NULL,
	"maintenanceIntervalKm" integer DEFAULT 5000 NOT NULL,
	"maintenanceIntervalDays" integer DEFAULT 180 NOT NULL,
	"insuranceExpiry" date,
	"registrationExpiry" date,
	"fitnessExpiry" date,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_registrationNumber_unique" UNIQUE("registrationNumber")
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_employeeId_employees_id_fk" FOREIGN KEY ("employeeId") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_logs" ADD CONSTRAINT "fuel_logs_vehicleId_vehicles_id_fk" FOREIGN KEY ("vehicleId") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "land_rentals" ADD CONSTRAINT "land_rentals_siteId_project_sites_id_fk" FOREIGN KEY ("siteId") REFERENCES "public"."project_sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_vehicleId_vehicles_id_fk" FOREIGN KEY ("vehicleId") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_roleId_roles_id_fk" FOREIGN KEY ("roleId") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_sites" ADD CONSTRAINT "project_sites_projectId_projects_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_companyId_companies_id_fk" FOREIGN KEY ("companyId") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_field_officers" ADD CONSTRAINT "site_field_officers_siteId_project_sites_id_fk" FOREIGN KEY ("siteId") REFERENCES "public"."project_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_field_officers" ADD CONSTRAINT "site_field_officers_employeeId_employees_id_fk" FOREIGN KEY ("employeeId") REFERENCES "public"."employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_vehicleId_vehicles_id_fk" FOREIGN KEY ("vehicleId") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_roleId_roles_id_fk" FOREIGN KEY ("roleId") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_assignments" ADD CONSTRAINT "vehicle_assignments_vehicleId_vehicles_id_fk" FOREIGN KEY ("vehicleId") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attachments_entity_idx" ON "attachments" USING btree ("entityType","entityId");--> statement-breakpoint
CREATE UNIQUE INDEX "dropdown_options_category_value_key" ON "dropdown_options" USING btree ("category","value");--> statement-breakpoint
CREATE INDEX "fuel_logs_vehicle_id_idx" ON "fuel_logs" USING btree ("vehicleId");--> statement-breakpoint
CREATE INDEX "maintenance_records_vehicle_id_idx" ON "maintenance_records" USING btree ("vehicleId");--> statement-breakpoint
CREATE UNIQUE INDEX "role_module_action_unique" ON "permissions" USING btree ("roleId","module","action");--> statement-breakpoint
CREATE INDEX "site_field_officers_site_id_idx" ON "site_field_officers" USING btree ("siteId");--> statement-breakpoint
CREATE INDEX "site_field_officers_employee_id_idx" ON "site_field_officers" USING btree ("employeeId");--> statement-breakpoint
CREATE INDEX "trips_vehicle_id_idx" ON "trips" USING btree ("vehicleId");--> statement-breakpoint
CREATE INDEX "vehicle_assignments_vehicle_id_idx" ON "vehicle_assignments" USING btree ("vehicleId");