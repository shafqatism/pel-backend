ALTER TABLE "attendance" ADD COLUMN "overtimeIn" timestamp;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "overtimeOut" timestamp;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "checkInLocation" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "checkOutLocation" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "overtimeInLocation" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "overtimeOutLocation" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "checkInPhoto" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "checkOutPhoto" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "overtimeInPhoto" text;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "overtimeOutPhoto" text;