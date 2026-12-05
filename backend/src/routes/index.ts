import { Router } from 'express';
import {
  forgotPassword,
  getAdminProfile,
  getCustomerProfile,
  googleLoginCustomer,
  loginAdmin,
  loginCustomer,
  logoutAdmin,
  logoutCustomer,
  refreshAdminToken,
  refreshCustomerToken,
  registerCustomer,
  resetPassword,
  updateCustomerProfile,
} from '../controllers/authController';
import {
  getCategoryBySlug,
  getPageBySlug,
  getProductBySlug,
  getSitemapData,
  getStorefrontBootstrap,
  listCategories,
  listFaqs,
  listProducts,
  listPublicReviews,
  submitContactInquiry,
  subscribeNewsletter,
} from '../controllers/catalogController';
import {
  applyCartCoupon,
  calculateCartPreview,
  getCart,
  getWishlist,
  removeCartItem,
  syncCartFromLocal,
  toggleWishlist,
  upsertCartItem,
} from '../controllers/cartController';
import {
  cancelCustomerOrder,
  createAddress,
  deleteAddress,
  downloadCustomerInvoice,
  getCustomerOrderDetails,
  listAddresses,
  listCustomerOrders,
  requestOrderReturn,
  submitProductReview,
  trackOrderPublic,
  updateAddress,
} from '../controllers/customerController';
import {
  completeSandboxPayment,
  createCheckoutOrder,
  handleRazorpayWebhook,
  markPaymentFailed,
  verifyRazorpayPayment,
} from '../controllers/checkoutPaymentController';
import {
  checkPincodeServiceability,
  getSandboxShippingDocument,
  handleShiprocketWebhook,
} from '../controllers/shippingController';
import {
  optionalCustomerAuth,
  requireAdminAuth,
  requireCustomerAuth,
} from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  addressSchema,
  cartItemSchema,
  checkoutCreateOrderSchema,
  contactInquirySchema,
  googleAuthSchema,
  loginSchema,
  registerSchema,
  reviewSchema,
  verifyPaymentSchema,
} from '../validators/schemas';
import adminRoutes from './adminRoutes';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'maison-tamra-api',
    timestamp: new Date().toISOString(),
    timezone: 'Asia/Kolkata',
  });
});

// Storefront & SEO Public Routes
router.get('/storefront/bootstrap', getStorefrontBootstrap);
router.get('/storefront/sitemap-data', getSitemapData);
router.get('/products', listProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/categories', listCategories);
router.get('/categories/:slug', getCategoryBySlug);
router.get('/pages/:slug', getPageBySlug);
router.get('/faqs', listFaqs);
router.post('/newsletter/subscribe', subscribeNewsletter);
router.post('/contact', validate(contactInquirySchema), submitContactInquiry);

// Customer Authentication
router.post('/auth/register', validate(registerSchema), registerCustomer);
router.post('/auth/login', validate(loginSchema), loginCustomer);
router.post('/auth/google', validate(googleAuthSchema), googleLoginCustomer);
router.post('/auth/refresh', refreshCustomerToken);
router.post('/auth/logout', logoutCustomer);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.get('/auth/me', requireCustomerAuth, getCustomerProfile);
router.patch('/auth/me', requireCustomerAuth, updateCustomerProfile);

// Admin Authentication (Separate System)
router.post('/admin/auth/login', validate(loginSchema), loginAdmin);
router.post('/admin/auth/refresh', refreshAdminToken);
router.post('/admin/auth/logout', logoutAdmin);
router.get('/admin/auth/me', requireAdminAuth, getAdminProfile);

// Cart & Wishlist
router.get('/cart', optionalCustomerAuth, getCart);
router.post('/cart/preview', optionalCustomerAuth, calculateCartPreview);
router.post('/cart/items', optionalCustomerAuth, validate(cartItemSchema), upsertCartItem);
router.delete('/cart/items/:variantId', optionalCustomerAuth, removeCartItem);
router.post('/cart/coupon', optionalCustomerAuth, applyCartCoupon);
router.post('/cart/sync', optionalCustomerAuth, syncCartFromLocal);

router.get('/wishlist', requireCustomerAuth, getWishlist);
router.post('/wishlist/toggle', requireCustomerAuth, toggleWishlist);

// Shipping Serviceability & Tracking
router.get('/shipping/serviceability', checkPincodeServiceability);
router.get('/shipping/sandbox-document/:docType/:ids', getSandboxShippingDocument);
router.get('/orders/track', trackOrderPublic);

// Checkout & Razorpay Payments
router.post(
  '/checkout/orders',
  optionalCustomerAuth,
  validate(checkoutCreateOrderSchema),
  createCheckoutOrder
);
router.post('/payments/razorpay/verify', validate(verifyPaymentSchema), verifyRazorpayPayment);
router.post('/payments/razorpay/fail', markPaymentFailed);
router.post('/payments/razorpay/sandbox-complete', completeSandboxPayment);

// Webhooks
router.post('/webhooks/razorpay', handleRazorpayWebhook);
router.post('/webhooks/shiprocket', handleShiprocketWebhook);

// Customer Account Routes
router.get('/account/addresses', requireCustomerAuth, listAddresses);
router.post('/account/addresses', requireCustomerAuth, validate(addressSchema), createAddress);
router.put('/account/addresses/:id', requireCustomerAuth, validate(addressSchema), updateAddress);
router.delete('/account/addresses/:id', requireCustomerAuth, deleteAddress);

router.get('/account/orders', requireCustomerAuth, listCustomerOrders);
router.get('/account/orders/:id', requireCustomerAuth, getCustomerOrderDetails);
router.post('/account/orders/:id/cancel', requireCustomerAuth, cancelCustomerOrder);
router.post('/account/orders/:id/return', requireCustomerAuth, requestOrderReturn);
router.get('/account/orders/:id/invoice', requireCustomerAuth, downloadCustomerInvoice);
router.post('/reviews', optionalCustomerAuth, validate(reviewSchema), submitProductReview);
router.get('/reviews', listPublicReviews);

// Admin Dashboard Routes
router.use('/admin', adminRoutes);

export default router;
