import PDFDocument from 'pdfkit';
import { IOrder } from '../models';

export interface InvoiceSettingsInput {
  brandName?: string;
  legalEntityName?: string;
  gstNumber?: string;
  atelierAddress?: string;
  invoiceFooterNote?: string;
}

export interface InvoiceOrderInput {
  orderNumber: string;
  invoiceNumber: string;
  createdAt: Date | string;
  paymentMethod: string;
  paymentStatus: string;
  shippingAddress: IOrder['shippingAddress'];
  pricing: IOrder['pricing'];
}

export interface InvoiceItemInput {
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export async function generateGstInvoicePdf(
  order: InvoiceOrderInput,
  items: InvoiceItemInput[],
  settings: InvoiceSettingsInput | null
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const brandName = settings?.brandName || 'Dark Power';
    const legalName = settings?.legalEntityName || 'Dark Power Confectionery Pvt. Ltd.';
    const gstin = settings?.gstNumber || '27AABCM8942K1Z5';
    const address =
      settings?.atelierAddress ||
      'Atelier 14, Kala Ghoda Heritage Precinct, Fort, Mumbai 400001, Maharashtra';

    // Header
    doc.rect(0, 0, doc.page.width, 96).fill('#351B16');
    doc.fillColor('#D6B77A').fontSize(22).text(brandName.toUpperCase(), 48, 28);
    doc
      .fillColor('#FFF8EE')
      .fontSize(9)
      .text('A Little Luxury, Naturally Sweet.', 48, 56);
    doc.fillColor('#FFF8EE').fontSize(14).text('TAX INVOICE', 400, 34, { align: 'right', width: 147 });
    doc
      .fontSize(9)
      .text(`Invoice: ${order.invoiceNumber}`, 360, 54, { align: 'right', width: 187 });

    // Seller & Buyer Details
    doc.fillColor('#351B16').fontSize(10);
    let y = 118;
    doc.font('Helvetica-Bold').text('Sold By:', 48, y);
    doc.font('Helvetica').text(legalName, 48, y + 14);
    doc.text(address, 48, y + 28, { width: 240 });
    doc.text(`GSTIN: ${gstin}`, 48, y + 58);

    doc.font('Helvetica-Bold').text('Billed & Shipped To:', 320, y);
    doc.font('Helvetica').text(order.shippingAddress.fullName, 320, y + 14);
    doc.text(
      `${order.shippingAddress.houseNumber}, ${order.shippingAddress.street}`,
      320,
      y + 28,
      { width: 225 }
    );
    doc.text(
      `${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}`,
      320,
      y + 52
    );
    doc.text(`Phone: ${order.shippingAddress.mobile}`, 320, y + 66);

    y += 95;
    doc
      .moveTo(48, y)
      .lineTo(547, y)
      .strokeColor('#E9DCCB')
      .stroke();

    y += 12;
    doc.font('Helvetica-Bold').fontSize(9);
    doc.text(`Order Number: ${order.orderNumber}`, 48, y);
    doc.text(
      `Order Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`,
      230,
      y
    );
    doc.text(`Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus.toUpperCase()})`, 390, y);

    // Items Table Header
    y += 28;
    doc.rect(48, y, 499, 24).fill('#F5EBDD');
    doc.fillColor('#351B16').font('Helvetica-Bold').fontSize(9);
    doc.text('Item & Variant', 56, y + 7);
    doc.text('HSN', 265, y + 7);
    doc.text('Qty', 325, y + 7);
    doc.text('Unit Price', 375, y + 7, { width: 70, align: 'right' });
    doc.text('Total (INR)', 455, y + 7, { width: 84, align: 'right' });

    y += 30;
    doc.font('Helvetica').fontSize(9);
    for (const item of items) {
      doc.fillColor('#351B16').text(`${item.productName} (${item.variantLabel})`, 56, y, { width: 200 });
      doc.text('1806', 265, y);
      doc.text(String(item.quantity), 325, y);
      doc.text(`₹${item.unitPrice.toFixed(2)}`, 375, y, { width: 70, align: 'right' });
      doc.text(`₹${item.lineTotal.toFixed(2)}`, 455, y, { width: 84, align: 'right' });
      y += 26;
    }

    y += 12;
    doc.moveTo(310, y).lineTo(547, y).strokeColor('#E9DCCB').stroke();
    y += 12;

    const addSummaryRow = (label: string, val: string, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 9);
      doc.text(label, 310, y);
      doc.text(val, 455, y, { width: 84, align: 'right' });
      y += 18;
    };

    addSummaryRow('Subtotal:', `₹${order.pricing.subtotal.toFixed(2)}`);
    if (order.pricing.discount > 0) {
      addSummaryRow(
        `Discount (${order.pricing.couponCode || 'Promo'}):`,
        `-₹${order.pricing.discount.toFixed(2)}`
      );
    }
    addSummaryRow('Insulated Shipping:', `₹${order.pricing.shippingCharge.toFixed(2)}`);
    addSummaryRow(
      `GST (${order.pricing.taxRatePercent}%):`,
      `₹${order.pricing.taxAmount.toFixed(2)}`
    );
    doc.moveTo(310, y).lineTo(547, y).strokeColor('#351B16').stroke();
    y += 8;
    addSummaryRow('Grand Total:', `₹${order.pricing.totalAmount.toFixed(2)}`, true);

    y += 30;
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#5B352B')
      .text(
        settings?.invoiceFooterNote ||
          'Crafted in small batches in Mumbai. Store in a cool, dry place between 16°C–20°C.',
        48,
        y,
        { width: 499, align: 'center' }
      );

    doc.end();
  });
}
