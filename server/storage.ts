import {
  contractors, clients, qualifications, jobEstimates, publicLinks, teamMembers,
  type Contractor, type InsertContractor,
  type Client, type InsertClient,
  type Qualification, type InsertQualification,
  type JobEstimate, type InsertJobEstimate,
  type PublicLink, type InsertPublicLink,
  type TeamMember, type InsertTeamMember,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";
import { randomBytes } from "crypto";

export interface IStorage {
  getContractorByUserId(userId: string): Promise<Contractor | undefined>;
  createContractor(data: InsertContractor): Promise<Contractor>;
  updateContractor(id: string, data: Partial<InsertContractor>): Promise<Contractor>;

  getClientsByContractor(contractorId: string): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(data: InsertClient): Promise<Client>;
  updateClientPhotos(id: string, photos: string[]): Promise<Client>;

  getQualificationByClient(clientId: string): Promise<Qualification | undefined>;
  getQualificationsByContractor(contractorId: string): Promise<Qualification[]>;
  upsertQualification(data: InsertQualification): Promise<Qualification>;

  getEstimateByClient(clientId: string): Promise<JobEstimate | undefined>;
  upsertEstimate(data: InsertJobEstimate): Promise<JobEstimate>;

  getLinksByContractor(contractorId: string): Promise<PublicLink[]>;
  getLinkByToken(token: string): Promise<PublicLink | undefined>;
  createLink(contractorId: string): Promise<PublicLink>;
  deleteLink(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getContractorByUserId(userId: string): Promise<Contractor | undefined> {
    const [c] = await db.select().from(contractors).where(eq(contractors.userId, userId));
    return c;
  }

  async createContractor(data: InsertContractor): Promise<Contractor> {
    const [c] = await db.insert(contractors).values(data).returning();
    return c;
  }

  async updateContractor(id: string, data: Partial<InsertContractor>): Promise<Contractor> {
    const [c] = await db.update(contractors).set(data).where(eq(contractors.id, id)).returning();
    return c;
  }

  async getClientsByContractor(contractorId: string): Promise<Client[]> {
    return db.select().from(clients).where(eq(clients.contractorId, contractorId)).orderBy(desc(clients.createdAt));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const [c] = await db.select().from(clients).where(eq(clients.id, id));
    return c;
  }

  async createClient(data: InsertClient): Promise<Client> {
    const [c] = await db.insert(clients).values(data).returning();
    return c;
  }

  async updateClientPhotos(id: string, photos: string[]): Promise<Client> {
    const [c] = await db.update(clients).set({ photos }).where(eq(clients.id, id)).returning();
    return c;
  }

  async getQualificationByClient(clientId: string): Promise<Qualification | undefined> {
    const [q] = await db.select().from(qualifications).where(eq(qualifications.clientId, clientId));
    return q;
  }

  async getQualificationsByContractor(contractorId: string): Promise<Qualification[]> {
    return db.select().from(qualifications).where(eq(qualifications.contractorId, contractorId));
  }

  async upsertQualification(data: InsertQualification): Promise<Qualification> {
    const totalScore =
      data.quality + data.completionSpeed + data.bidResponseSpeed +
      data.price + data.warranty + data.noSmoking +
      data.politicalAffiliation + data.fluentEnglish +
      data.bidderOnJobsite + data.abilityToMonitor + data.communication;

    const existing = await this.getQualificationByClient(data.clientId);
    if (existing) {
      const [q] = await db
        .update(qualifications)
        .set({ ...data, totalScore })
        .where(eq(qualifications.id, existing.id))
        .returning();
      return q;
    }

    const [q] = await db
      .insert(qualifications)
      .values({ ...data, totalScore })
      .returning();
    return q;
  }

  async getEstimateByClient(clientId: string): Promise<JobEstimate | undefined> {
    const [e] = await db.select().from(jobEstimates).where(eq(jobEstimates.clientId, clientId));
    return e;
  }

  async upsertEstimate(data: InsertJobEstimate): Promise<JobEstimate> {
    const existing = await this.getEstimateByClient(data.clientId);
    if (existing) {
      const [e] = await db
        .update(jobEstimates)
        .set(data)
        .where(eq(jobEstimates.id, existing.id))
        .returning();
      return e;
    }
    const [e] = await db.insert(jobEstimates).values(data).returning();
    return e;
  }

  async getLinksByContractor(contractorId: string): Promise<PublicLink[]> {
    return db.select().from(publicLinks).where(eq(publicLinks.contractorId, contractorId)).orderBy(desc(publicLinks.createdAt));
  }

  async getLinkByToken(token: string): Promise<PublicLink | undefined> {
    const [l] = await db.select().from(publicLinks).where(eq(publicLinks.token, token));
    return l;
  }

  async createLink(contractorId: string): Promise<PublicLink> {
    const token = randomBytes(32).toString("hex");
    const [l] = await db.insert(publicLinks).values({ contractorId, token, active: true }).returning();
    return l;
  }

  async deleteLink(id: string): Promise<void> {
    await db.delete(publicLinks).where(eq(publicLinks.id, id));
  }
}

export const storage = new DatabaseStorage();
