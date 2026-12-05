# Maison Tamra — System Architecture & Implementation Plan

## 1. Overview
Maison Tamra is a dual-system, production-grade luxury dates chocolate e-commerce platform serving customers across India:
1. **Customer Storefront (`frontend/app/(store)`, `products`, `collections`, `checkout`, `account`)**: Server-rendered & statically optimized Next.js 15 App Router storefront with Belgian chocolate atelier aesthetic (`#351B16`, `#5B352B`, `#D6B77A`, `#FFF8EE`, `#F5EBDD`, `#E9DCCB`, Playfair Display + Inter).
2. **Admin Operations Suite (`frontend/app/admin`)**: Dedicated, role-protected back-office dashboard for products, variants, inventory logs, orders (13-state lifecycle), Shiprocket logistics, customers, coupons, CMS content, SEO metadata, analytics/CSV/XLSX reports, and system settings.
3. **Express + MongoDB REST API (`backend/src`)**: Modular TypeScript API with Mongoose schemas, JWT + HTTP-only refresh token cookies, RBAC, Zod request validation, Razorpay payment & webhook verification, Shiprocket modular logistics adapter, Cloudinary media uploads, PDFKit GST invoices, and email/SMS notification services.

---

## 2. Architecture Diagram

```
[Customer Browser / Search Crawlers]      [Admin Operator Browser]
              |                                     |
              v                                     v
   Next.js 15 App Router (Vercel)  <---SSR/SEO---> /admin/*
   - Dynamic Metadata & JSON-LD
   - XML Sitemap & robots.txt
   - Razorpay Checkout SDK
              |
              | HTTPS REST + HTTP-only Refresh Cookie
              v
   Express.js API Server (Render)
   ├── Security: Helmet, CORS, Rate Limiter, Mongo Sanitize, XSS Guard
   ├── Auth: JWT Access + Rotating Refresh Token + Google OAuth + RBAC
   ├── Modules: Catalog, Cart, Checkout, Orders, Reviews, Coupons, CMS, SEO, Reports
   ├── Integrations:
   │    ├── Razorpay (Orders, HMAC Signature Verify, Webhooks, Refunds)
   │    ├── Shiprocket (Modular IShippingProvider: Serviceability, Rates, AWB, Labels, NDR, Webhooks)
   │    ├── Cloudinary (Signed/Multer image uploads)
   │    ├── Email (Resend / Nodemailer SMTP) & SMS/WhatsApp (MSG91 / Sandbox)
   └── MongoDB Atlas (23 Mongoose Models + Indexes)
```

---

## 3. Database Schema Architecture (23 Collections)
1. `User` — Customers, hashed passwords, Google OAuth ID, loyalty/block status, wishlist refs.
2. `Admin` — Dedicated admin/staff accounts with granular RBAC permissions (`super_admin`, `operations`, `catalog`, `support`).
3. `Category` — Collections & categories with SEO fields and display ordering.
4. `Product` — Core chocolate product metadata, ingredients, nutrition facts, origin, chocolate type, SEO metadata, rating aggregates, draft/published state.
5. `ProductVariant` — Weight/pack-size variants (`150g`, `250g`, `500g`, `1kg Hamper`), SKU, price, discountPrice, stock, lowStockThreshold.
6. `Address` — Saved Indian delivery addresses (PIN, state, city, landmark, addressType, geolocation).
7. `Cart` — Persistent user/session cart items tied to product + variant + applied coupon.
8. `Wishlist` — Customer saved product collections.
9. `Coupon` — Percentage/fixed coupons, min order, max discount, usage limits, per-user limits, first-order, product-specific.
10. `Order` — Complete order snapshot, pricing breakdown (subtotal, discount, GST, shipping, total), 13-stage lifecycle status + timestamped `statusHistory`, internal admin notes, COD flag, GST invoice number.
11. `OrderItem` — Normalized line items with variant, SKU, unit price, tax rate, quantity.
12. `Payment` — Razorpay orderId, paymentId, signature verification status, payment method (`upi`, `card`, `netbanking`, `wallet`, `cod`), state (`pending`, `paid`, `failed`, `refunded`), receipt URL.
13. `Refund` — Customer/admin initiated refund requests, Razorpay refundId, reason, status.
14. `Shipment` — Shiprocket orderId, shipmentId, AWB, courier name, tracking URL, pickup scheduled date, label/manifest URLs, NDR status, reverse pickup flags, tracking events.
15. `Review` — Verified purchase customer reviews, ratings, moderation status.
16. `Banner` — Hero & promotional banners controlled via CMS.
17. `Page` — Dynamic CMS pages (About Us, Our Ingredients, Our Process, Policies) + custom redirects.
18. `FAQ` — Categorized FAQs for homepage, product pages, and FAQ page.
19. `Notification` — Customer & Admin notification log (email, SMS, in-app) with read state.
20. `InventoryLog` — Immutable stock adjustment audit trail (sale, restock, admin edit, return).
21. `SEOSettings` — Global & page-level SEO defaults, canonical base, robots directives, OG image, GSC/GA4/GTM/Pixel IDs, structured data toggles, URL redirects.
22. `WebsiteSettings` — Brand name, logo, GSTIN, invoice prefix, Razorpay/Shiprocket mode & config, COD toggle, shipping rules, tax rates, currency (INR), timezone (`Asia/Kolkata`), announcement bar, navigation, footer, testimonials, social links.
23. `AdminAuditLog` — Immutable security audit trail of all admin mutations (user, action, resource, IP, timestamp, diff).

---

## 4. Order Lifecycle & Payment Integrity
- **Order States**: `Order Placed` -> `Payment Confirmed` -> `Processing` -> `Packed` -> `Ready for Pickup` -> `Shipped` -> `In Transit` -> `Out for Delivery` -> `Delivered` -> (`Cancelled` | `Return Requested` -> `Returned` -> `Refunded`).
- **Idempotency & Anti-Tampering**: Razorpay orders are created strictly from server-side variant prices, coupon validation, GST rules, and Shiprocket/shipping rules. Payment confirmation requires cryptographic HMAC-SHA256 verification (`razorpay_order_id|razorpay_payment_id`) or signed webhook verification (`X-Razorpay-Signature`). Duplicate callbacks are idempotently ignored.
- **Modular Shipping**: `IShippingProvider` interface abstracts serviceability, rate calculation, shipment creation, AWB assignment, pickup, labels, manifests, tracking, NDR, and reverse pickup, with `ShiprocketProvider` supporting live API + realistic deterministic sandbox mode when credentials are omitted.
