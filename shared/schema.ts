import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const contractors = pgTable("contractors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  businessName: text("business_name"),
  plan: varchar("plan", { length: 20 }).notNull().default("trial"),
  trialStartDate: timestamp("trial_start_date").defaultNow(),
  contractingTypes: text("contracting_types").array(),
});

export const teamMembers = pgTable("team_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contractorId: varchar("contractor_id").notNull(),
  userId: varchar("user_id").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("member"),
});

export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contractorId: varchar("contractor_id").notNull(),
  name: text("name").notNull(),
  address: text("address"),
  email: text("email"),
  phone: text("phone"),
  bidsReceived: integer("bids_received"),
  completionDate: text("completion_date"),
  contractingType: varchar("contracting_type", { length: 50 }),
  preferredPayment: varchar("preferred_payment", { length: 30 }),
  photos: text("photos").array(),
  notes: text("notes"),
  bidStage: varchar("bid_stage", { length: 30 }).notNull().default("qualifying"),
  scheduledBidDate: text("scheduled_bid_date"),
  scheduledBidTime: text("scheduled_bid_time"),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const BID_STAGES = [
  "qualifying",
  "bid_scheduled",
  "bid_denied",
  "site_visit_completed",
  "bid_completed",
  "bid_accepted",
  "bid_rejected",
  "bid_needs_edit",
  "job_completed",
] as const;

export const BID_STAGE_LABELS: Record<string, string> = {
  qualifying: "Qualifying",
  bid_scheduled: "Bid Scheduled",
  bid_denied: "Bid Denied",
  site_visit_completed: "Site Visit Completed",
  bid_completed: "Bid Completed",
  bid_accepted: "Bid Accepted",
  bid_rejected: "Bid Rejected",
  bid_needs_edit: "Bid Needs Edit",
  job_completed: "Job Completed",
};

export const qualifications = pgTable("qualifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").notNull(),
  contractorId: varchar("contractor_id").notNull(),
  quality: integer("quality").notNull().default(5),
  completionSpeed: integer("completion_speed").notNull().default(5),
  bidResponseSpeed: integer("bid_response_speed").notNull().default(5),
  price: integer("price").notNull().default(5),
  warranty: integer("warranty").notNull().default(5),
  noSmoking: integer("no_smoking").notNull().default(5),
  politicalAffiliation: integer("political_affiliation").notNull().default(5),
  fluentEnglish: integer("fluent_english").notNull().default(5),
  bidderOnJobsite: integer("bidder_on_jobsite").notNull().default(5),
  abilityToMonitor: integer("ability_to_monitor").notNull().default(5),
  communication: integer("communication").notNull().default(5),
  totalScore: integer("total_score"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const jobEstimates = pgTable("job_estimates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").notNull(),
  contractorId: varchar("contractor_id").notNull(),
  items: jsonb("items").notNull().default([]),
  totalPrice: decimal("total_price", { precision: 12, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const publicLinks = pgTable("public_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contractorId: varchar("contractor_id").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const clientInvites = pgTable("client_invites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contractorId: varchar("contractor_id").notNull(),
  email: text("email").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertContractorSchema = createInsertSchema(contractors).omit({ id: true, trialStartDate: true });
export const insertTeamMemberSchema = createInsertSchema(teamMembers).omit({ id: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export const insertQualificationSchema = createInsertSchema(qualifications).omit({ id: true, createdAt: true, totalScore: true });
export const insertJobEstimateSchema = createInsertSchema(jobEstimates).omit({ id: true, createdAt: true });
export const insertPublicLinkSchema = createInsertSchema(publicLinks).omit({ id: true, createdAt: true });
export const insertClientInviteSchema = createInsertSchema(clientInvites).omit({ id: true, createdAt: true });

export type Contractor = typeof contractors.$inferSelect;
export type InsertContractor = z.infer<typeof insertContractorSchema>;
export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Qualification = typeof qualifications.$inferSelect;
export type InsertQualification = z.infer<typeof insertQualificationSchema>;
export type JobEstimate = typeof jobEstimates.$inferSelect;
export type InsertJobEstimate = z.infer<typeof insertJobEstimateSchema>;
export type PublicLink = typeof publicLinks.$inferSelect;
export type InsertPublicLink = z.infer<typeof insertPublicLinkSchema>;
export type ClientInvite = typeof clientInvites.$inferSelect;
export type InsertClientInvite = z.infer<typeof insertClientInviteSchema>;

export type EstimateItem = {
  description: string;
  price: number;
};

export const CONTRACTING_TYPES = [
  "Landscaping",
  "Roofing",
  "General Contracting",
  "Plumbing",
  "Electrical",
  "Mechanical",
] as const;

export const PAYMENT_METHODS = [
  "Cash",
  "Check",
  "Venmo",
  "PayPal",
  "CashApp",
  "Financing",
] as const;

export const QUALIFICATION_LABELS: Record<string, string> = {
  quality: "Quality",
  completionSpeed: "Completion Speed",
  bidResponseSpeed: "Bid Response Speed",
  price: "Price",
  warranty: "Warranty",
  noSmoking: "No Smoking",
  politicalAffiliation: "Political Affiliation",
  fluentEnglish: "Fluent English Speaking",
  bidderOnJobsite: "Bidder On Jobsite",
  abilityToMonitor: "Ability to Monitor",
  communication: "Communication",
};
