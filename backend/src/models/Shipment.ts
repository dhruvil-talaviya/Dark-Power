import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITrackingActivity {
  date: string;
  status: string;
  activity: string;
  location: string;
}

export interface IShipment extends Document {
  order: Types.ObjectId;
  provider: string;
  providerOrderId?: string;
  providerShipmentId?: string;
  awbCode?: string;
  courierCompanyId?: number;
  courierName?: string;
  trackingUrl?: string;
  labelUrl?: string;
  manifestUrl?: string;
  pickupScheduledDate?: string;
  pickupTokenNumber?: string;
  shippingStatus: string;
  isNdr: boolean;
  ndrReason?: string;
  ndrActionTaken?: string;
  isReversePickup: boolean;
  reverseShipmentId?: string;
  reverseAwbCode?: string;
  estimatedDeliveryDate?: string;
  trackingEvents: ITrackingActivity[];
  lastSyncedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const shipmentSchema = new Schema<IShipment>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true, index: true },
    provider: { type: String, default: 'shiprocket' },
    providerOrderId: String,
    providerShipmentId: { type: String, index: true },
    awbCode: { type: String, sparse: true, index: true },
    courierCompanyId: Number,
    courierName: String,
    trackingUrl: String,
    labelUrl: String,
    manifestUrl: String,
    pickupScheduledDate: String,
    pickupTokenNumber: String,
    shippingStatus: { type: String, default: 'Pending Creation', index: true },
    isNdr: { type: Boolean, default: false, index: true },
    ndrReason: String,
    ndrActionTaken: String,
    isReversePickup: { type: Boolean, default: false },
    reverseShipmentId: String,
    reverseAwbCode: String,
    estimatedDeliveryDate: String,
    trackingEvents: [
      {
        date: String,
        status: String,
        activity: String,
        location: String,
      },
    ],
    lastSyncedAt: Date,
  },
  { timestamps: true }
);

export const Shipment = mongoose.model<IShipment>('Shipment', shipmentSchema);
