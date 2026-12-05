import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAddress extends Document {
  user: Types.ObjectId;
  fullName: string;
  mobile: string;
  pincode: string;
  state: string;
  city: string;
  houseNumber: string;
  street: string;
  landmark?: string;
  addressType: 'Home' | 'Work' | 'Gift' | 'Other';
  isDefault: boolean;
  coordinates?: { lat: number; lng: number };
  createdAt: Date;
  updatedAt: Date;
}

const addressSchema = new Schema<IAddress>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true, match: /^[1-9][0-9]{5}$/ },
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    houseNumber: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true },
    addressType: { type: String, enum: ['Home', 'Work', 'Gift', 'Other'], default: 'Home' },
    isDefault: { type: Boolean, default: false },
    coordinates: {
      lat: Number,
      lng: Number,
    },
  },
  { timestamps: true }
);

export const Address = mongoose.model<IAddress>('Address', addressSchema);
