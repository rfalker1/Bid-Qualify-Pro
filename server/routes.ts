import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertClientSchema, insertQualificationSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

async function getOrCreateContractor(userId: string) {
  let contractor = await storage.getContractorByUserId(userId);
  if (!contractor) {
    contractor = await storage.createContractor({ userId, plan: "trial" });
  }
  return contractor;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  app.use("/uploads", (req, res, next) => {
    const filePath = path.join(uploadDir, path.basename(req.path));
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ message: "File not found" });
    }
  });

  app.get("/api/contractor", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      res.json(contractor);
    } catch (error) {
      res.status(500).json({ message: "Failed to get contractor" });
    }
  });

  app.patch("/api/contractor", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const { businessName } = req.body;
      const updated = await storage.updateContractor(contractor.id, { businessName });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update contractor" });
    }
  });

  app.get("/api/clients", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const clientList = await storage.getClientsByContractor(contractor.id);
      res.json(clientList);
    } catch (error) {
      res.status(500).json({ message: "Failed to get clients" });
    }
  });

  app.get("/api/clients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.id);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: "Failed to get client" });
    }
  });

  app.post("/api/clients", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const parsed = insertClientSchema.omit({ contractorId: true }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
      }
      const client = await storage.createClient({
        ...parsed.data,
        contractorId: contractor.id,
      });
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: "Failed to create client" });
    }
  });

  app.post("/api/clients/:id/photos", isAuthenticated, upload.array("photos", 3), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.id);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }

      const files = req.files as Express.Multer.File[];
      const newPhotos = files.map((f) => `/uploads/${f.filename}`);
      const existingPhotos = client.photos || [];
      const allPhotos = [...existingPhotos, ...newPhotos].slice(0, 3);

      const updated = await storage.updateClientPhotos(req.params.id, allPhotos);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to upload photos" });
    }
  });

  app.get("/api/qualifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const quals = await storage.getQualificationsByContractor(contractor.id);
      res.json(quals);
    } catch (error) {
      res.status(500).json({ message: "Failed to get qualifications" });
    }
  });

  app.get("/api/qualifications/:clientId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.clientId);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }
      const qual = await storage.getQualificationByClient(req.params.clientId);
      res.json(qual || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to get qualification" });
    }
  });

  app.post("/api/qualifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const { clientId, ...scores } = req.body;
      
      const client = await storage.getClient(clientId);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }

      const qual = await storage.upsertQualification({
        clientId,
        contractorId: contractor.id,
        quality: Number(scores.quality) || 5,
        completionSpeed: Number(scores.completionSpeed) || 5,
        bidResponseSpeed: Number(scores.bidResponseSpeed) || 5,
        price: Number(scores.price) || 5,
        warranty: Number(scores.warranty) || 5,
        noSmoking: Number(scores.noSmoking) || 5,
        politicalAffiliation: Number(scores.politicalAffiliation) || 5,
        fluentEnglish: Number(scores.fluentEnglish) || 5,
        bidderOnJobsite: Number(scores.bidderOnJobsite) || 5,
        abilityToMonitor: Number(scores.abilityToMonitor) || 5,
        communication: Number(scores.communication) || 5,
      });
      res.json(qual);
    } catch (error) {
      res.status(500).json({ message: "Failed to save qualification" });
    }
  });

  app.get("/api/estimates/:clientId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.clientId);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }
      const estimate = await storage.getEstimateByClient(req.params.clientId);
      res.json(estimate || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to get estimate" });
    }
  });

  app.post("/api/estimates", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const { clientId, items, totalPrice } = req.body;

      const client = await storage.getClient(clientId);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }

      const estimate = await storage.upsertEstimate({
        clientId,
        contractorId: contractor.id,
        items: items || [],
        totalPrice: String(totalPrice || "0"),
      });
      res.json(estimate);
    } catch (error) {
      res.status(500).json({ message: "Failed to save estimate" });
    }
  });

  app.get("/api/links", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const links = await storage.getLinksByContractor(contractor.id);
      res.json(links);
    } catch (error) {
      res.status(500).json({ message: "Failed to get links" });
    }
  });

  app.post("/api/links", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const link = await storage.createLink(contractor.id);
      res.json(link);
    } catch (error) {
      res.status(500).json({ message: "Failed to create link" });
    }
  });

  app.delete("/api/links/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteLink(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete link" });
    }
  });

  app.get("/api/public/link/:token", async (req, res) => {
    try {
      const link = await storage.getLinkByToken(req.params.token);
      if (!link) return res.status(404).json({ message: "Link not found" });
      res.json({ contractorId: link.contractorId, active: link.active });
    } catch (error) {
      res.status(500).json({ message: "Failed to verify link" });
    }
  });

  app.post("/api/public/submit/:token", async (req, res) => {
    try {
      const link = await storage.getLinkByToken(req.params.token);
      if (!link || !link.active) return res.status(404).json({ message: "Link not found or inactive" });

      const client = await storage.createClient({
        ...req.body,
        contractorId: link.contractorId,
      });
      res.json(client);
    } catch (error) {
      res.status(500).json({ message: "Failed to submit" });
    }
  });

  app.post("/api/public/photos/:clientId/:token", upload.array("photos", 3), async (req, res) => {
    try {
      const link = await storage.getLinkByToken(req.params.token);
      if (!link || !link.active) return res.status(404).json({ message: "Invalid link" });

      const client = await storage.getClient(req.params.clientId);
      if (!client || client.contractorId !== link.contractorId) {
        return res.status(404).json({ message: "Client not found" });
      }

      const files = req.files as Express.Multer.File[];
      const newPhotos = files.map((f) => `/uploads/${f.filename}`);
      const existingPhotos = client.photos || [];
      const allPhotos = [...existingPhotos, ...newPhotos].slice(0, 3);
      const updated = await storage.updateClientPhotos(req.params.clientId, allPhotos);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to upload photos" });
    }
  });

  return httpServer;
}
