# BidQualify Pro

## Overview
BidQualify Pro is a contractor lead qualification tool. Contractors use it to score and prioritize potential clients using 11 criteria (1-10 scale). Clients can submit project details via public shareable forms.

## Architecture
- **Frontend**: React + Vite + Tailwind + shadcn/ui + wouter routing
- **Backend**: Express + Drizzle ORM + PostgreSQL
- **Auth**: Replit OpenID Connect (sessions stored in PostgreSQL)
- **File uploads**: Multer (saved to /uploads directory)
- **Theme**: Orange primary brand color (#F59E0B style)

## Key Features
- Landing page with pricing (Solo $10/mo, Business $23/mo, 30-day free trial)
- Dashboard with client pipeline overview
- Client management (CRUD with contact info, contracting type, payment prefs)
- 11-point qualification scoring system (sliders 1-10)
- Bid Pipeline: Multi-stage tracking (Qualifying → Bid Scheduled → Site Visit Completed → Bid Completed → Bid Accepted/Rejected/Needs Edit → Job Completed)
  - Schedule bid visits with date/time
  - Deny bids with automatic client email notification
  - Track bid lifecycle through completion and acceptance
  - Job Completed stage auto-archives client
- Client archiving system (archived clients page at /archived, restore/delete archived clients)
- Job estimate builder (line items with description/price)
- Public intake forms via shareable links
- Photo uploads (up to 3 per client)
- Dark/light theme toggle

## Data Model
- **users** / **sessions**: Auth tables (Replit Auth)
- **contractors**: Linked to users, has plan and business name
- **clients**: Client leads with contact info, project details, bid stage tracking (bidStage, scheduledBidDate, scheduledBidTime), archived boolean
- **qualifications**: 11 scoring criteria per client
- **job_estimates**: Line item estimates per client (JSON items array)
- **public_links**: Shareable tokens for client intake forms

## API Routes
- GET/PATCH `/api/contractor` - Contractor profile
- GET/POST `/api/clients` - Client CRUD
- GET `/api/clients/:id` - Single client
- POST `/api/clients/:id/photos` - Upload photos
- GET/POST `/api/qualifications` - Qualification scores
- GET `/api/qualifications/:clientId` - Client qualification
- GET/POST `/api/estimates` - Job estimates
- GET `/api/estimates/:clientId` - Client estimate
- GET/POST/DELETE `/api/links` - Public link management
- GET `/api/public/link/:token` - Verify public link
- POST `/api/public/submit/:token` - Public form submission
- POST `/api/public/photos/:clientId/:token` - Public photo upload

## User Preferences
- Brand logo provided as attached asset (Bidqualifypro_icon.png)
- Orange/black brand colors
