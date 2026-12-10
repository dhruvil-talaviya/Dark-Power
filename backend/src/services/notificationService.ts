import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { env } from '../config/env';
import { Notification, WebsiteSettings } from '../models';
import { getOrComputeCached } from '../utils/bootstrapCache';

export interface NotificationPayload {
  audience: 'customer' | 'admin';
  userId?: string;
  eventType: string;
  title: string;
  message: string;
  recipientEmail?: string;
  recipientPhone?: string;
  htmlBody?: string;
  metadata?: Record<string, unknown>;
}

class NotificationService {
  private getResend(): Resend | null {
    if (
      env.email.provider === 'resend' &&
      env.email.resendApiKey &&
      !env.email.resendApiKey.includes('replace_with')
    ) {
      return new Resend(env.email.resendApiKey);
    }
    return null;
  }

  private getTransporter() {
    if (
      env.email.smtpHost &&
      env.email.smtpUser &&
      !env.email.smtpUser.includes('replace_with')
    ) {
      return nodemailer.createTransport({
        host: env.email.smtpHost,
        port: env.email.smtpPort,
        secure: env.email.smtpSecure,
        auth: {
          user: env.email.smtpUser,
          pass: env.email.smtpPass,
        },
      });
    }
    return null;
  }

  private buildLuxuryEmailHtml(title: string, message: string): string {
    return `
      <div style="background:#FFF8EE;padding:40px 24px;font-family:Georgia,serif;color:#351B16;">
        <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E9DCCB;padding:36px;">
          <div style="text-align:center;border-bottom:1px solid #E9DCCB;padding-bottom:20px;margin-bottom:24px;">
            <p style="letter-spacing:0.25em;font-size:11px;text-transform:uppercase;color:#D6B77A;margin:0;">MAISON TAMRA</p>
            <h1 style="font-size:24px;margin:8px 0 0;color:#351B16;">${title}</h1>
          </div>
          <p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#5B352B;">${message}</p>
          <div style="margin-top:32px;padding-top:20px;border-top:1px solid #E9DCCB;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#5B352B;">
            <p style="margin:0;">A Little Luxury, Naturally Sweet.</p>
            <p style="margin:6px 0 0;">Dark Power Confectionery Pvt. Ltd. • Fort, Mumbai</p>
          </div>
        </div>
      </div>
    `;
  }

  async sendEmail(to: string, subject: string, text: string, html?: string): Promise<boolean> {
    if (!to) return false;
    const htmlContent = html || this.buildLuxuryEmailHtml(subject, text);

    const resend = this.getResend();
    if (resend) {
      try {
        await resend.emails.send({
          from: env.email.from,
          to,
          subject,
          text,
          html: htmlContent,
        });
        return true;
      } catch (err) {
        console.error('[Resend] Email delivery error:', err);
      }
    }

    const transporter = this.getTransporter();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: env.email.from,
          to,
          subject,
          text,
          html: htmlContent,
        });
        return true;
      } catch (err) {
        console.error('[Nodemailer] Email delivery error:', err);
      }
    }

    if (env.nodeEnv !== 'test') {
      console.log(`[Email Sandbox] To: ${to} | Subject: ${subject}`);
    }
    return true;
  }

  async sendSms(phone: string, message: string): Promise<boolean> {
    if (!phone) return false;
    if (
      env.sms.provider === 'msg91' &&
      env.sms.msg91AuthKey &&
      !env.sms.msg91AuthKey.includes('replace_with')
    ) {
      try {
        await fetch('https://control.msg91.com/api/v5/flow/', {
          method: 'POST',
          headers: {
            authkey: env.sms.msg91AuthKey,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            template_id: env.sms.msg91TemplateId,
            sender: env.sms.msg91SenderId,
            short_url: '0',
            mobiles: phone.replace(/[^0-9]/g, ''),
            var1: message,
          }),
        });
        return true;
      } catch (err) {
        console.error('[SMS] Delivery failed:', err);
      }
    }
    if (env.nodeEnv !== 'test') {
      console.log(`[SMS Sandbox] To: ${phone} | Message: ${message}`);
    }
    return true;
  }

  async notify(payload: NotificationPayload): Promise<void> {
    const settings = await getOrComputeCached('settings:notifications', 30_000, async () =>
      WebsiteSettings.findOne({ key: 'global' })
        .select('emailNotificationsEnabled smsNotificationsEnabled adminAlertEmail')
        .lean()
    );
    const emailEnabled = settings?.emailNotificationsEnabled ?? true;
    const smsEnabled = settings?.smsNotificationsEnabled ?? true;

    let emailSent = true;
    if (payload.recipientEmail && emailEnabled) {
      emailSent = await this.sendEmail(
        payload.recipientEmail,
        payload.title,
        payload.message,
        payload.htmlBody
      );
    }

    if (payload.recipientPhone && smsEnabled) {
      await this.sendSms(payload.recipientPhone, `${payload.title}: ${payload.message}`);
    }

    await Notification.create({
      audience: payload.audience,
      user: payload.userId,
      channel: payload.recipientEmail ? 'email' : 'in_app',
      eventType: payload.eventType,
      title: payload.title,
      message: payload.message,
      recipientEmail: payload.recipientEmail,
      recipientPhone: payload.recipientPhone,
      status: emailSent ? 'sent' : 'failed',
      metadata: payload.metadata,
    });
  }

  async notifyAdminAlert(eventType: string, title: string, message: string, metadata?: Record<string, unknown>) {
    const settings = await getOrComputeCached('settings:notifications', 30_000, async () =>
      WebsiteSettings.findOne({ key: 'global' })
        .select('emailNotificationsEnabled smsNotificationsEnabled adminAlertEmail')
        .lean()
    );
    await this.notify({
      audience: 'admin',
      eventType,
      title,
      message,
      recipientEmail: settings?.adminAlertEmail || 'operations@maisontamra.in',
      metadata,
    });
  }
}

export const notificationService = new NotificationService();
