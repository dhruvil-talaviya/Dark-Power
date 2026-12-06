import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  apiUrl: process.env.API_URL || 'http://localhost:5000',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/maison_tamra',

  jwt: {
    accessSecret:
      process.env.JWT_ACCESS_SECRET || 'maison_tamra_dev_access_secret_change_in_prod_32chars',
    refreshSecret:
      process.env.JWT_REFRESH_SECRET || 'maison_tamra_dev_refresh_secret_change_in_prod_32chars',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  cookie: {
    domain: process.env.COOKIE_DOMAIN || undefined,
    secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  },

  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || 'admin@maisontamra.in',
    password: process.env.SEED_ADMIN_PASSWORD || 'TamraLuxury#2026!',
  },

  razorpay: {
    mode: (process.env.RAZORPAY_MODE || 'sandbox') as 'sandbox' | 'live',
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || 'maison_tamra_webhook_dev_secret',
  },

  shiprocket: {
    mode: (process.env.SHIPROCKET_MODE || 'sandbox') as 'sandbox' | 'live',
    email: process.env.SHIPROCKET_EMAIL || '',
    password: process.env.SHIPROCKET_PASSWORD || '',
    webhookToken: process.env.SHIPROCKET_WEBHOOK_TOKEN || 'maison_tamra_shiprocket_dev_token',
    pickupLocation: process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary Atelier Mumbai',
    originPincode: process.env.SHIPROCKET_ORIGIN_PINCODE || '400001',
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  uploadMaxFileSizeMb: Math.min(5, Math.max(1, Number(process.env.UPLOAD_MAX_FILE_SIZE_MB) || 2)),

  email: {
    provider: (process.env.EMAIL_PROVIDER || 'smtp') as 'resend' | 'smtp',
    from: process.env.EMAIL_FROM || 'Dark Power <concierge@darkpower.in>',
    resendApiKey: process.env.RESEND_API_KEY || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
  },

  sms: {
    provider: (process.env.SMS_PROVIDER || 'sandbox') as 'msg91' | 'sandbox',
    msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
    msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',
    msg91SenderId: process.env.MSG91_SENDER_ID || 'MTAMRA',
  },
};
