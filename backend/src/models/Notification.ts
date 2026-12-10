import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotification extends Document {
  audience: 'customer' | 'admin';
  user?: Types.ObjectId;
  channel: 'email' | 'sms' | 'whatsapp' | 'in_app';
  eventType: string;
  title: string;
  message: string;
  recipientEmail?: string;
  recipientPhone?: string;
  status: 'queued' | 'sent' | 'failed';
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    audience: { type: String, enum: ['customer', 'admin'], required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    channel: { type: String, enum: ['email', 'sms', 'whatsapp', 'in_app'], required: true },
    eventType: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    recipientEmail: String,
    recipientPhone: String,
    status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'sent' },
    isRead: { type: Boolean, default: false, index: true },
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true }
);

notificationSchema.index({ audience: 1, eventType: 1, createdAt: -1 });
notificationSchema.index({ audience: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
