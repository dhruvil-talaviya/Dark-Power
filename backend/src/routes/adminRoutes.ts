import { Router } from 'express';
import {
  adminAddOrderNote,
  adminCreateCategory,
  adminCreateCoupon,
  adminCreateProduct,
  adminDeleteBanner,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteFaq,
  adminDeleteProduct,
  adminDownloadInvoice,
  adminExportCustomersCsv,
  adminGetCmsState,
  adminGetCustomerDetail,
  adminGetOrderDetails,
  adminListCategories,
  adminListCoupons,
  adminListCustomers,
  adminListInquiries,
  adminListNotifications,
  adminMarkInquiryRead,
  adminListOrders,
  adminListProducts,
  adminProcessRefund,
  adminToggleBlockCustomer,
  adminUpdateCategory,
  adminUpdateCoupon,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUpdateSeoSettings,
  adminUpdateWebsiteSettings,
  adminUploadImages,
  adminUpsertBanner,
  adminUpsertFaq,
  adminUpsertPage,
  getDashboardOverview,
} from '../controllers/adminController';
import {
  adminExportReport,
  adminGetReportsAnalytics,
} from '../controllers/adminReportsController';
import {
  adminCreateShipment,
  adminGenerateLabelAndManifest,
  adminHandleNdr,
  adminInitiateReversePickup,
  adminSchedulePickup,
  adminSyncTracking,
} from '../controllers/shippingController';
import { requireAdminAuth, requireAdminPermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { couponSchema, updateOrderStatusSchema } from '../validators/schemas';
import { uploadMiddleware } from '../services/mediaService';
import { invalidateBootstrapCache } from '../utils/bootstrapCache';

const router = Router();

router.use(requireAdminAuth);
router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', invalidateBootstrapCache);
  }
  next();
});

// Overview
router.get('/overview', getDashboardOverview);

// Media upload
router.post('/upload', uploadMiddleware.array('images', 8), adminUploadImages);

// Products & Categories
router.get('/products', adminListProducts);
router.post('/products', requireAdminPermission('catalog'), adminCreateProduct);
router.put('/products/:id', requireAdminPermission('catalog'), adminUpdateProduct);
router.delete('/products/:id', requireAdminPermission('catalog'), adminDeleteProduct);

router.get('/categories', adminListCategories);
router.post('/categories', requireAdminPermission('catalog'), adminCreateCategory);
router.put('/categories/:id', requireAdminPermission('catalog'), adminUpdateCategory);
router.delete('/categories/:id', requireAdminPermission('catalog'), adminDeleteCategory);

// Orders
router.get('/orders', adminListOrders);
router.get('/orders/:id', adminGetOrderDetails);
router.patch(
  '/orders/:id/status',
  requireAdminPermission('operations'),
  validate(updateOrderStatusSchema),
  adminUpdateOrderStatus
);
router.post('/orders/:id/notes', adminAddOrderNote);
router.post('/orders/:id/refund', requireAdminPermission('operations'), adminProcessRefund);
router.get('/orders/:id/invoice', adminDownloadInvoice);

// Shiprocket Logistics
router.post('/orders/:orderId/shipping/create', adminCreateShipment);
router.post('/orders/:orderId/shipping/pickup', adminSchedulePickup);
router.post('/orders/:orderId/shipping/documents', adminGenerateLabelAndManifest);
router.post('/orders/:orderId/shipping/sync', adminSyncTracking);
router.post('/orders/:orderId/shipping/ndr', adminHandleNdr);
router.post('/orders/:orderId/shipping/reverse-pickup', adminInitiateReversePickup);

// Customers
router.get('/customers', adminListCustomers);
router.get('/customers/export', adminExportCustomersCsv);
router.get('/customers/:id', adminGetCustomerDetail);
router.patch('/customers/:id/block', adminToggleBlockCustomer);

// Coupons
router.get('/coupons', adminListCoupons);
router.post('/coupons', validate(couponSchema), adminCreateCoupon);
router.put('/coupons/:id', adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

// CMS, SEO & Settings
router.get('/cms', adminGetCmsState);
router.put('/settings', adminUpdateWebsiteSettings);
router.put('/seo', adminUpdateSeoSettings);
router.post('/banners', adminUpsertBanner);
router.put('/banners/:id', adminUpsertBanner);
router.delete('/banners/:id', adminDeleteBanner);
router.post('/faqs', adminUpsertFaq);
router.put('/faqs/:id', adminUpsertFaq);
router.delete('/faqs/:id', adminDeleteFaq);
router.post('/pages', adminUpsertPage);
router.put('/pages/:id', adminUpsertPage);

// Reports & Notifications
router.get('/reports', adminGetReportsAnalytics);
router.get('/reports/export', adminExportReport);
router.get('/inquiries', adminListInquiries);
router.patch('/inquiries/:id/read', adminMarkInquiryRead);
router.get('/notifications', adminListNotifications);

export default router;
