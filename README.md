# Maison Tamra — Luxury Dates Chocolate E-Commerce Platform

> **"A Little Luxury, Naturally Sweet."**  
> Full-stack MERN + Next.js 15 App Router luxury e-commerce storefront and enterprise admin operations suite built for Indian pan-India D2C chocolate commerce.

---

## Architecture Highlights

- **Customer Storefront (`/frontend`)**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons. Server-rendered pages with dynamic metadata, XML sitemap, `robots.txt`, JSON-LD (`Product`, `Organization`, `WebSite`, `BreadcrumbList`, verified `AggregateRating`), GA4/GTM/Meta Pixel/GSC support.
- **Admin Dashboard (`/admin`)**: Separate administrator login, KPI & revenue/sales charts, Products & Variants CRUD with image uploads, 13-stage Order Lifecycle + GST PDF invoices + notes, Shiprocket Fulfillment (Serviceability, Rate Comparison, AWB, Pickup, Labels, Manifests, Tracking Sync, NDR, Reverse Pickup), Customer Directory & LTV, Coupon Engine, Live Website CMS, SEO & Redirect Manager, CSV/Excel Reports, Settings (COD toggle, GST, Shipping rules), and Audit Trail.
- **Backend API (`/backend`)**: Node.js, Express, TypeScript, MongoDB/Mongoose (24 collections), JWT + HTTP-only Refresh Cookies, Google OAuth, RBAC, Zod Validation, Helmet, Rate Limiting, Mongo Sanitize, Razorpay Orders + HMAC Signature + Webhook Verification + Refunds, Modular `IShippingProvider` + Shiprocket API, PDFKit GST Invoices, Nodemailer/Resend + SMS Notifications, Cloudinary/Local Media Uploads.

---

## Local Development Setup

### 1. Prerequisites
- Node.js `>= 20`
- MongoDB (`mongod` locally or MongoDB Atlas URI)

### 2. Environment Variables
Copy `.env.example` to `backend/.env` and `frontend/.env.local`:
```bash
cp .env.example backend/.env
```
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_replace_with_key_id
```

### 3. Install & Seed
```bash
npm install
npm run seed
```

### 4. Run Development Servers
In two terminals:
```bash
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:3000
```

- **Storefront**: `http://localhost:3000`
- **Admin Console**: `http://localhost:3000/admin`
- **Default Admin Seed Credentials**:
  - Email: `admin@maisontamra.in` (from `SEED_ADMIN_EMAIL`)
  - Password: `TamraLuxury#2026!` (from `SEED_ADMIN_PASSWORD`)

### 5. Run Tests & Production Builds
```bash
npm run test:backend
npm run build
```

---

## Documentation
- [System Architecture](docs/ARCHITECTURE.md)
- [Production Deployment Guide (Vercel, Render, MongoDB Atlas, Cloudinary)](docs/DEPLOYMENT.md)
- [REST API Reference](docs/API.md)
