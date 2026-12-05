# Maison Tamra REST API Reference (`/api/v1`)

## Public & Storefront
- `GET /health` — Health & timezone check
- `GET /storefront/bootstrap` — Initial WebsiteSettings, SEOSettings, Banners, Categories, FAQs, Best Sellers
- `GET /storefront/sitemap-data` — Slugs & timestamps for `sitemap.xml` and `robots.txt`
- `GET /products` — Query `search`, `category`, `chocolateType`, `ingredient`, `minPrice`, `maxPrice`, `bestSeller`, `sort`, `page`, `limit`
- `GET /products/:slug` — Product detail, variants, approved reviews, related products
- `GET /categories` & `GET /categories/:slug`
- `GET /pages/:slug` & `GET /faqs`
- `POST /newsletter/subscribe` & `POST /contact`
- `GET /shipping/serviceability?pincode=&weight=` — Indian PIN code check & courier rates
- `GET /orders/track?orderNumber=&email=` — Public order & shipment tracking

## Customer Auth & Account
- `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `POST /auth/refresh`, `POST /auth/logout`
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `GET /auth/me`, `PATCH /auth/me`
- `GET|POST /account/addresses`, `PUT|DELETE /account/addresses/:id`
- `GET /account/orders`, `GET /account/orders/:id`, `POST /account/orders/:id/cancel`, `POST /account/orders/:id/return`, `GET /account/orders/:id/invoice`
- `GET /wishlist`, `POST /wishlist/toggle`, `POST /reviews`

## Cart, Checkout & Razorpay
- `GET /cart`, `POST /cart/items`, `DELETE /cart/items/:variantId`, `POST /cart/coupon`, `POST /cart/sync`
- `POST /checkout/orders` — Server-side priced order + Razorpay order creation
- `POST /payments/razorpay/verify` — Cryptographic HMAC signature verification
- `POST /payments/razorpay/fail` — Failure recording
- `POST /webhooks/razorpay` & `POST /webhooks/shiprocket`

## Admin Operations (`/api/v1/admin/*`, Requires Admin JWT)
- `POST /admin/auth/login`, `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `GET /admin/auth/me`
- `GET /admin/overview`
- `POST /admin/upload`
- `GET|POST /admin/products`, `PUT|DELETE /admin/products/:id`
- `GET|POST /admin/categories`, `PUT|DELETE /admin/categories/:id`
- `GET /admin/orders`, `GET /admin/orders/:id`, `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/notes`, `POST /admin/orders/:id/refund`, `GET /admin/orders/:id/invoice`
- `POST /admin/orders/:orderId/shipping/{create|pickup|documents|sync|ndr|reverse-pickup}`
- `GET /admin/customers`, `GET /admin/customers/export`, `GET /admin/customers/:id`, `PATCH /admin/customers/:id/block`
- `GET|POST /admin/coupons`, `PUT|DELETE /admin/coupons/:id`
- `GET /admin/cms`, `PUT /admin/settings`, `PUT /admin/seo`, `POST|PUT|DELETE /admin/banners`, `POST|PUT|DELETE /admin/faqs`, `POST|PUT /admin/pages`
- `GET /admin/reports`, `GET /admin/reports/export?format=csv|xlsx`, `GET /admin/notifications`
