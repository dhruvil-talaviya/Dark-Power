# Production Deployment Guide

## 1. Database — MongoDB Atlas
1. Create an M10+ (or M0 dev) cluster on MongoDB Atlas in the **Mumbai (`ap-south-1`)** region for lowest latency across India.
2. Enable **Automated Continuous Backups** (daily snapshots + point-in-time recovery) under Atlas Backup settings.
3. Whitelist Render's outbound IPs (or configure VPC Peering) and copy the SRV connection string into `MONGODB_URI`.
4. Run `npm run seed` once against production `MONGODB_URI` to create the initial admin, default WebsiteSettings, SEOSettings, and starter collections—then immediately change the seeded admin password.

## 2. Backend API — Render
1. Create a new **Web Service** on Render pointing to `/backend`.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm start`
4. Set all backend environment variables from `.env.example`:
   - `NODE_ENV=production`
   - `TZ=Asia/Kolkata`
   - `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (64+ random hex chars)
   - `COOKIE_SECURE=true`, `CORS_ORIGINS=https://maisontamra.in,https://www.maisontamra.in`
   - `RAZORPAY_MODE=live`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `SHIPROCKET_MODE=live`, `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_WEBHOOK_TOKEN`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` (or SMTP credentials)
5. Register webhooks:
   - **Razorpay Dashboard**: `https://api.maisontamra.in/api/v1/webhooks/razorpay` (events: `payment.captured`, `payment.failed`, `refund.processed`).
   - **Shiprocket Dashboard**: `https://api.maisontamra.in/api/v1/webhooks/shiprocket` with `x-api-key: <SHIPROCKET_WEBHOOK_TOKEN>`.

## 3. Frontend Storefront & Admin — Vercel
1. Import repository in Vercel and set **Root Directory** to `frontend`.
2. Set environment variables:
   - `NEXT_PUBLIC_API_URL=https://api.maisontamra.in/api/v1`
   - `NEXT_PUBLIC_SITE_URL=https://maisontamra.in`
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
   - `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_META_PIXEL_ID`
3. Attach your custom domain with HTTPS enabled on both Vercel (`maisontamra.in`) and Render (`api.maisontamra.in`).

## 4. Google Search Console & Analytics
1. Verify ownership via `NEXT_PUBLIC_GSC_VERIFICATION` (or configure live via Admin → SEO & Tracking).
2. Submit `https://maisontamra.in/sitemap.xml` in Google Search Console.
