import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertClientSchema, insertQualificationSchema, QUALIFICATION_LABELS, BID_STAGES } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";
import sgMail from "@sendgrid/mail";
import QRCode from "qrcode";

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

  app.get("/api/contractor/qrcode", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      let links = await storage.getLinksByContractor(contractor.id);
      let link = links.find((l) => l.active);
      if (!link) {
        link = await storage.createLink(contractor.id);
      }
      const protocol = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers.host;
      const publicUrl = `${protocol}://${host}/form/${link.token}`;
      const qrDataUrl = await QRCode.toDataURL(publicUrl, {
        width: 400,
        margin: 2,
        color: { dark: "#000000", light: "#ffffff" },
      });
      res.json({ qrDataUrl, publicUrl, token: link.token });
    } catch (error) {
      console.error("QR code error:", error);
      res.status(500).json({ message: "Failed to generate QR code" });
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

  app.patch("/api/clients/:id/bid-stage", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.id);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }

      const { bidStage, scheduledBidDate, scheduledBidTime } = req.body;
      if (!bidStage || !BID_STAGES.includes(bidStage)) {
        return res.status(400).json({ message: "Invalid bid stage" });
      }

      const updated = await storage.updateClientBidStage(
        req.params.id,
        bidStage,
        scheduledBidDate,
        scheduledBidTime
      );

      let emailSent = false;
      if (bidStage === "bid_denied" && client.email && process.env.SENDGRID_API_KEY) {
        try {
          sgMail.setApiKey(process.env.SENDGRID_API_KEY);
          const businessName = contractor.businessName || "The contractor";
          await sgMail.send({
            to: client.email,
            from: process.env.SENDGRID_FROM_EMAIL || "noreply@bidqualifypro.com",
            subject: `Update on your project inquiry`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #F59E0B;">BidQualify Pro</h2>
                <p>Hello ${client.name},</p>
                <p>Thank you for your interest in working with <strong>${businessName}</strong>. After careful consideration, we have decided not to pursue this opportunity at this time.</p>
                <p>We appreciate you reaching out and wish you the best with your project.</p>
                <p>Best regards,<br/>${businessName}</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                <p style="color: #999; font-size: 12px;">This message was sent via BidQualify Pro.</p>
              </div>
            `,
          });
          emailSent = true;
        } catch (emailError) {
          console.error("Failed to send denial email:", emailError);
        }
      }

      res.json({ ...updated, emailSent });
    } catch (error) {
      console.error("Bid stage update error:", error);
      res.status(500).json({ message: "Failed to update bid stage" });
    }
  });

  app.delete("/api/clients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.id);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }
      await storage.deleteClient(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  app.get("/api/clients/archived/list", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const archivedClients = await storage.getArchivedClientsByContractor(contractor.id);
      res.json(archivedClients);
    } catch (error) {
      res.status(500).json({ message: "Failed to get archived clients" });
    }
  });

  app.patch("/api/clients/:id/unarchive", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const client = await storage.getClient(req.params.id);
      if (!client || client.contractorId !== contractor.id) {
        return res.status(404).json({ message: "Client not found" });
      }
      const updated = await storage.unarchiveClient(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to unarchive client" });
    }
  });

  app.get("/api/invites", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const invites = await storage.getInvitesByContractor(contractor.id);
      res.json(invites);
    } catch (error) {
      res.status(500).json({ message: "Failed to get invites" });
    }
  });

  app.post("/api/invites", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contractor = await getOrCreateContractor(userId);
      const { email } = req.body;

      if (!email || typeof email !== "string" || !email.includes("@")) {
        return res.status(400).json({ message: "Valid email is required" });
      }

      const invite = await storage.createInvite(contractor.id, email);

      const appUrl = `${req.protocol}://${req.get("host")}`;
      const inviteUrl = `${appUrl}/invite/${invite.token}`;

      if (process.env.SENDGRID_API_KEY) {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        const businessName = contractor.businessName || "A contractor";
        await sgMail.send({
          to: email,
          from: process.env.SENDGRID_FROM_EMAIL || "noreply@bidqualifypro.com",
          subject: `${businessName} has invited you to share your project details`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #F59E0B;">BidQualify Pro</h2>
              <p>Hello,</p>
              <p><strong>${businessName}</strong> has invited you to share your project information. Please click the button below to fill out your details, including your contact information, project preferences, and photos.</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${inviteUrl}" style="background-color: #F59E0B; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                  Fill Out Project Details
                </a>
              </div>
              <p style="color: #666; font-size: 14px;">Or copy and paste this link into your browser:</p>
              <p style="color: #666; font-size: 14px; word-break: break-all;">${inviteUrl}</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
              <p style="color: #999; font-size: 12px;">This invitation was sent via BidQualify Pro.</p>
            </div>
          `,
        });
      }

      res.json(invite);
    } catch (error: any) {
      console.error("Invite error:", error);
      res.status(500).json({ message: "Failed to send invite" });
    }
  });

  app.get("/api/invite/:token", async (req, res) => {
    try {
      const invite = await storage.getInviteByToken(req.params.token);
      if (!invite) return res.status(404).json({ message: "Invite not found" });
      res.json({ contractorId: invite.contractorId, email: invite.email, status: invite.status });
    } catch (error) {
      res.status(500).json({ message: "Failed to verify invite" });
    }
  });

  app.post("/api/invite/:token/submit", upload.array("photos", 3), async (req, res) => {
    try {
      const invite = await storage.getInviteByToken(req.params.token);
      if (!invite || invite.status === "completed") {
        return res.status(404).json({ message: "Invite not found or already completed" });
      }

      const body = JSON.parse(req.body.data || "{}");

      if (!body.name || !body.name.trim()) {
        return res.status(400).json({ message: "Name is required" });
      }
      const email = body.email || invite.email;
      const phone = body.phone;
      if (!email || !email.trim()) {
        return res.status(400).json({ message: "Email is required" });
      }
      if (!phone || !phone.trim()) {
        return res.status(400).json({ message: "Phone is required" });
      }

      const client = await storage.createClient({
        contractorId: invite.contractorId,
        name: body.name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: body.address || "",
        contractingType: body.contractingType || "",
        preferredPayment: body.preferredPayment || "",
        bidsReceived: body.bidsReceived ? Number(body.bidsReceived) : undefined,
        completionDate: body.completionDate || "",
        notes: body.notes || "",
      });

      if (body.qualifications) {
        const qualKeys = Object.keys(QUALIFICATION_LABELS);
        const qualData: any = {
          clientId: client.id,
          contractorId: invite.contractorId,
        };
        qualKeys.forEach((k) => {
          qualData[k] = Number(body.qualifications[k]) || 5;
        });
        await storage.upsertQualification(qualData);
      }

      const files = req.files as Express.Multer.File[];
      if (files && files.length > 0) {
        const photos = files.map((f) => `/uploads/${f.filename}`).slice(0, 3);
        await storage.updateClientPhotos(client.id, photos);
      }

      await storage.updateInviteStatus(invite.id, "completed");

      res.json({ success: true, clientId: client.id });
    } catch (error) {
      console.error("Invite submit error:", error);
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
