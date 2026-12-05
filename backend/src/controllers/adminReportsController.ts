import { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import { Coupon, Order, OrderItem, Payment, Refund, User } from '../models';
import { asyncHandler } from '../utils/helpers';

export const adminGetReportsAnalytics = asyncHandler(async (_req: Request, res: Response) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const sumPeriod = async (since: Date) => {
    const agg = await Order.aggregate([
      { $match: { createdAt: { $gte: since }, orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, revenue: { $sum: '$pricing.totalAmount' }, orders: { $sum: 1 } } },
    ]);
    return { revenue: agg[0]?.revenue || 0, orders: agg[0]?.orders || 0 };
  };

  const [
    daily,
    weekly,
    monthly,
    annual,
    revenueByProduct,
    revenueByCategory,
    ordersByStatus,
    paymentSummary,
    refundSummary,
    couponPerformance,
    customerAcquisition,
  ] = await Promise.all([
    sumPeriod(startOfDay),
    sumPeriod(startOfWeek),
    sumPeriod(startOfMonth),
    sumPeriod(startOfYear),
    OrderItem.aggregate([
      {
        $group: {
          _id: '$product',
          productName: { $first: '$productName' },
          unitsSold: { $sum: '$quantity' },
          revenue: { $sum: '$lineTotal' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 12 },
    ]),
    OrderItem.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: '$productDoc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'productDoc.category',
          foreignField: '_id',
          as: 'catDoc',
        },
      },
      { $unwind: '$catDoc' },
      {
        $group: {
          _id: '$catDoc._id',
          categoryName: { $first: '$catDoc.name' },
          unitsSold: { $sum: '$quantity' },
          revenue: { $sum: '$lineTotal' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 }, amount: { $sum: '$pricing.totalAmount' } } },
    ]),
    Payment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    Refund.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    Coupon.find().select('code discountType discountValue usedCount totalDiscountGiven isActive').lean(),
    User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          newCustomers: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      salesSummary: { daily, weekly, monthly, annual },
      revenueByProduct,
      revenueByCategory,
      ordersByStatus,
      paymentSummary,
      refundSummary,
      couponPerformance,
      customerAcquisition,
    },
  });
});

export const adminExportReport = asyncHandler(async (req: Request, res: Response) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const orders = await Order.find().sort({ createdAt: -1 }).lean();

  const rows = orders.map((o) => ({
    OrderNumber: o.orderNumber,
    InvoiceNumber: o.invoiceNumber,
    CustomerName: o.customerName,
    CustomerEmail: o.customerEmail,
    City: o.shippingAddress.city,
    State: o.shippingAddress.state,
    Pincode: o.shippingAddress.pincode,
    SubtotalINR: o.pricing.subtotal,
    DiscountINR: o.pricing.discount,
    ShippingINR: o.pricing.shippingCharge,
    GSTINR: o.pricing.taxAmount,
    TotalINR: o.pricing.totalAmount,
    PaymentMethod: o.paymentMethod,
    PaymentStatus: o.paymentStatus,
    OrderStatus: o.orderStatus,
    Date: new Date(o.createdAt).toISOString(),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Orders Report');

  if (format === 'xlsx') {
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="maison-tamra-sales-report.xlsx"');
    return res.send(buffer);
  }

  const csv = XLSX.utils.sheet_to_csv(ws);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="maison-tamra-sales-report.csv"');
  res.send(csv);
});
