import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../../config/env';
import { WebsiteSettings } from '../../models';

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  mode: 'sandbox' | 'live';
  keyId: string;
}

export interface RazorpayRefundResult {
  id: string;
  paymentId: string;
  amount: number;
  status: string;
}

class RazorpayService {
  private getClient(): { client: Razorpay | null; isSandbox: boolean; keyId: string; keySecret: string } {
    const keyId = env.razorpay.keyId;
    const keySecret = env.razorpay.keySecret;
    const hasRealKeys =
      keyId &&
      keySecret &&
      !keyId.includes('replace_with') &&
      !keySecret.includes('replace_with');

    if (hasRealKeys && env.razorpay.mode === 'live') {
      return {
        client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
        isSandbox: false,
        keyId,
        keySecret,
      };
    }

    if (hasRealKeys) {
      return {
        client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
        isSandbox: true,
        keyId,
        keySecret,
      };
    }

    return {
      client: null,
      isSandbox: true,
      keyId: keyId || 'rzp_test_maisontamra_sandbox',
      keySecret: keySecret || 'maison_tamra_sandbox_secret_key',
    };
  }

  async createOrder(
    amountInRupees: number,
    receipt: string,
    notes: Record<string, string> = {}
  ): Promise<RazorpayOrderResult> {
    const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
    const { client, isSandbox, keyId } = this.getClient();
    const amountInPaise = Math.round(amountInRupees * 100);

    if (client) {
      try {
        const order = await client.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes,
        });
        return {
          id: order.id,
          amount: Number(order.amount),
          currency: order.currency,
          receipt: order.receipt || receipt,
          status: order.status,
          mode: settings?.razorpayMode || (isSandbox ? 'sandbox' : 'live'),
          keyId,
        };
      } catch (err) {
        if (env.razorpay.mode === 'live') throw err;
        console.warn('[Razorpay] Falling back to sandbox order generation:', err);
      }
    }

    const sandboxId = `order_sbx_${crypto.randomBytes(8).toString('hex')}`;
    return {
      id: sandboxId,
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      status: 'created',
      mode: 'sandbox',
      keyId,
    };
  }

  verifyPaymentSignature(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string
  ): boolean {
    const { keySecret } = this.getClient();
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpaySignature));
    } catch {
      return false;
    }
  }

  generateSandboxSignature(razorpayOrderId: string, razorpayPaymentId: string): string {
    const { keySecret } = this.getClient();
    return crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
  }

  verifyWebhookSignature(rawBody: string | Buffer, signature: string): boolean {
    if (!signature) return false;
    const expected = crypto
      .createHmac('sha256', env.razorpay.webhookSecret)
      .update(rawBody)
      .digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    } catch {
      return false;
    }
  }

  async initiateRefund(
    paymentId: string,
    amountInRupees: number,
    notes: Record<string, string> = {}
  ): Promise<RazorpayRefundResult> {
    const { client } = this.getClient();
    const amountInPaise = Math.round(amountInRupees * 100);

    if (client && !paymentId.startsWith('pay_sbx_')) {
      const refund = await client.payments.refund(paymentId, {
        amount: amountInPaise,
        notes,
      });
      return {
        id: refund.id,
        paymentId,
        amount: amountInRupees,
        status: refund.status || 'processed',
      };
    }

    return {
      id: `rfnd_sbx_${crypto.randomBytes(7).toString('hex')}`,
      paymentId,
      amount: amountInRupees,
      status: 'processed',
    };
  }
}

export const razorpayService = new RazorpayService();
