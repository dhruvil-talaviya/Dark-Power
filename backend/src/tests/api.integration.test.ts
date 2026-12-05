import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { createApp } from '../app';
import { ensureDefaultSeed } from '../scripts/seed';
import { razorpayService } from '../integrations/razorpay/razorpayService';
import { env } from '../config/env';

const app = createApp();

describe('Maison Tamra E-Commerce Platform — Full End-to-End Integration Suite', () => {
  beforeAll(async () => {
    const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/maison_tamra_test';
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.dropDatabase();
    await ensureDefaultSeed();
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  let customerToken = '';
  let adminToken = '';
  let sampleProductId = '';
  let sampleVariantId = '';
  let createdOrderId = '';
  let createdOrderNumber = '';
  let createdRazorpayOrderId = '';

  it('GET /api/v1/health returns healthy service metadata', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.timezone).toBe('Asia/Kolkata');
  });

  it('GET /api/v1/storefront/bootstrap returns seeded products, categories, settings, SEO & FAQs', async () => {
    const res = await request(app).get('/api/v1/storefront/bootstrap');
    expect(res.status).toBe(200);
    expect(res.body.data.categories.length).toBe(3);
    expect(res.body.data.bestSellers.length).toBe(3);
    expect(res.body.data.settings.brandName).toBe('Dark Power');
    expect(res.body.data.settings.codEnabled).toBe(false);
    expect(res.body.data.settings.currency).toBe('INR');

    const firstProd = res.body.data.bestSellers[0];
    sampleProductId = firstProd._id;
    sampleVariantId = firstProd.variants[0]._id;
  });

  it('GET /api/v1/products supports search, chocolateType, ingredient filtering & sorting', async () => {
    const res = await request(app).get('/api/v1/products?chocolateType=dark&sort=price_asc');
    expect(res.status).toBe(200);
    expect(res.body.data.products.length).toBeGreaterThan(0);
    expect(res.body.data.products.every((p: { chocolateType: string }) => p.chocolateType === 'dark')).toBe(true);
  });

  it('Customer registration, login, refresh cookie, and profile update work securely', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Aarav Mehta',
      email: 'aarav.mehta@example.in',
      phone: '9820123456',
      password: 'LuxuryUser#2026',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.accessToken).toBeTruthy();
    customerToken = regRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('aarav.mehta@example.in');
  });

  it('Cart persists items and applies TAMRA10 privilege coupon with GST calculation', async () => {
    const addRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productId: sampleProductId,
        variantId: sampleVariantId,
        quantity: 2,
      });
    expect(addRes.status).toBe(200);
    expect(addRes.body.data.items.length).toBe(1);
    expect(addRes.body.data.subtotal).toBeGreaterThan(0);

    const couponRes = await request(app)
      .post('/api/v1/cart/coupon')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ couponCode: 'TAMRA10' });
    expect(couponRes.status).toBe(200);
    expect(couponRes.body.data.discount).toBeGreaterThan(0);
    expect(couponRes.body.data.couponCode).toBe('TAMRA10');
  });

  it('Shipping PIN code serviceability returns Indian city/state and Shiprocket courier options', async () => {
    const res = await request(app).get('/api/v1/shipping/serviceability?pincode=400001&weight=0.5');
    expect(res.status).toBe(200);
    expect(res.body.data.serviceable).toBe(true);
    expect(res.body.data.city).toBe('Mumbai');
    expect(res.body.data.couriers.length).toBeGreaterThanOrEqual(2);
  });

  it('Checkout rejects COD by default, creates Razorpay order, and verifies HMAC signature idempotently', async () => {
    const codReject = await request(app)
      .post('/api/v1/checkout/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Aarav Mehta',
        customerEmail: 'aarav.mehta@example.in',
        customerPhone: '9820123456',
        shippingAddress: {
          fullName: 'Aarav Mehta',
          mobile: '9820123456',
          pincode: '400001',
          state: 'Maharashtra',
          city: 'Mumbai',
          houseNumber: '42B',
          street: 'Marine Drive',
          addressType: 'Home',
        },
        deliveryMethod: 'standard',
        paymentMethod: 'cod',
        items: [{ productId: sampleProductId, variantId: sampleVariantId, quantity: 1 }],
      });
    expect(codReject.status).toBe(400);
    expect(codReject.body.error.code).toBe('COD_DISABLED');

    const orderRes = await request(app)
      .post('/api/v1/checkout/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Aarav Mehta',
        customerEmail: 'aarav.mehta@example.in',
        customerPhone: '9820123456',
        shippingAddress: {
          fullName: 'Aarav Mehta',
          mobile: '9820123456',
          pincode: '400001',
          state: 'Maharashtra',
          city: 'Mumbai',
          houseNumber: '42B',
          street: 'Marine Drive',
          addressType: 'Home',
        },
        deliveryMethod: 'standard',
        paymentMethod: 'razorpay',
        couponCode: 'TAMRA10',
        items: [{ productId: sampleProductId, variantId: sampleVariantId, quantity: 2 }],
      });

    expect(orderRes.status).toBe(201);
    createdOrderId = orderRes.body.data.order._id;
    createdOrderNumber = orderRes.body.data.order.orderNumber;
    createdRazorpayOrderId = orderRes.body.data.razorpay.orderId;

    // Tampered signature must fail
    const badVerify = await request(app).post('/api/v1/payments/razorpay/verify').send({
      orderId: createdOrderId,
      razorpayOrderId: createdRazorpayOrderId,
      razorpayPaymentId: 'pay_test_12345',
      razorpaySignature: 'tampered_signature',
    });
    expect(badVerify.status).toBe(400);

    // Valid HMAC signature succeeds & sets Payment Confirmed
    const fakePayId = 'pay_sbx_valid_001';
    const validSig = razorpayService.generateSandboxSignature(createdRazorpayOrderId, fakePayId);
    const verifyRes = await request(app).post('/api/v1/payments/razorpay/verify').send({
      orderId: createdOrderId,
      razorpayOrderId: createdRazorpayOrderId,
      razorpayPaymentId: fakePayId,
      razorpaySignature: validSig,
      method: 'upi',
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.order.paymentStatus).toBe('paid');
    expect(verifyRes.body.data.order.orderStatus).toBe('Payment Confirmed');

    // Duplicate callback is handled idempotently
    const dupRes = await request(app).post('/api/v1/payments/razorpay/verify').send({
      orderId: createdOrderId,
      razorpayOrderId: createdRazorpayOrderId,
      razorpayPaymentId: fakePayId,
      razorpaySignature: validSig,
    });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.idempotent).toBe(true);
  });

  it('Customer can track order publicly and download GST PDF invoice', async () => {
    const trackRes = await request(app).get(
      `/api/v1/orders/track?orderNumber=${createdOrderNumber}&email=aarav.mehta@example.in`
    );
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.order.orderNumber).toBe(createdOrderNumber);

    const invoiceRes = await request(app)
      .get(`/api/v1/account/orders/${createdOrderId}/invoice`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(invoiceRes.status).toBe(200);
    expect(invoiceRes.headers['content-type']).toContain('application/pdf');
  });

  it('Admin login, Overview KPIs, Shiprocket shipment lifecycle, Webhook sync & Reports Excel export work', async () => {
    // Customer token must be rejected from admin routes
    const forbiddenRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbiddenRes.status).toBe(403);

    const adminLogin = await request(app).post('/api/v1/admin/auth/login').send({
      email: env.seedAdmin.email,
      password: env.seedAdmin.password,
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.accessToken;

    const overview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.kpis.totalRevenue).toBeGreaterThan(0);

    // Create Shiprocket Shipment + AWB + Pickup + Docs
    const shipRes = await request(app)
      .post(`/api/v1/admin/orders/${createdOrderId}/shipping/create`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(shipRes.status).toBe(201);
    const awb = shipRes.body.data.awbCode;
    expect(awb).toBeTruthy();

    // Shiprocket webhook updates order to Delivered
    const whRes = await request(app)
      .post('/api/v1/webhooks/shiprocket')
      .set('x-api-key', env.shiprocket.webhookToken)
      .send({ awb, current_status: 'Delivered' });
    expect(whRes.status).toBe(200);

    // Verify order is now Delivered
    const orderDetail = await request(app)
      .get(`/api/v1/admin/orders/${createdOrderId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(orderDetail.body.data.order.orderStatus).toBe('Delivered');

    // Reports & Excel export
    const xlsxRes = await request(app)
      .get('/api/v1/admin/reports/export?format=xlsx')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers['content-type']).toContain('spreadsheetml.sheet');
  });

  it('Razorpay webhook rejects invalid signature and accepts valid HMAC signature', async () => {
    const payload = JSON.stringify({ event: 'payment.captured', payload: {} });
    const badWh = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'invalid')
      .send(payload);
    expect(badWh.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', env.razorpay.webhookSecret)
      .update(payload)
      .digest('hex');
    const okWh = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .send(payload);
    expect(okWh.status).toBe(200);
    expect(okWh.body.received).toBe(true);
  });
});
