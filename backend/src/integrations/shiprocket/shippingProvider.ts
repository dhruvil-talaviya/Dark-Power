export interface ServiceabilityQuery {
  pickupPincode: string;
  deliveryPincode: string;
  weightKg: number;
  cod?: boolean;
}

export interface CourierOption {
  courierCompanyId: number;
  courierName: string;
  rate: number;
  etd: string;
  estimatedDays: number;
  isRecommended: boolean;
  coldChainSupported: boolean;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  city: string;
  state: string;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  couriers: CourierOption[];
  message: string;
}

export interface CreateShipmentInput {
  orderNumber: string;
  orderDate: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  weightKg: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  subTotal: number;
  paymentMethod: 'Prepaid' | 'COD';
  items: Array<{
    name: string;
    sku: string;
    units: number;
    sellingPrice: number;
  }>;
}

export interface CreatedShipmentResult {
  providerOrderId: string;
  providerShipmentId: string;
  status: string;
}

export interface AwbAssignmentResult {
  awbCode: string;
  courierCompanyId: number;
  courierName: string;
  trackingUrl: string;
}

export interface TrackingResponse {
  awbCode: string;
  currentStatus: string;
  estimatedDeliveryDate?: string;
  events: Array<{
    date: string;
    status: string;
    activity: string;
    location: string;
  }>;
}

export interface IShippingProvider {
  readonly providerName: string;
  checkServiceability(query: ServiceabilityQuery): Promise<ServiceabilityResult>;
  createShipment(input: CreateShipmentInput): Promise<CreatedShipmentResult>;
  assignAwb(shipmentId: string, courierId?: number): Promise<AwbAssignmentResult>;
  schedulePickup(shipmentId: string, pickupDate?: string): Promise<{ pickupToken: string; scheduledDate: string }>;
  generateLabel(shipmentIds: string[]): Promise<{ labelUrl: string }>;
  generateManifest(shipmentIds: string[]): Promise<{ manifestUrl: string }>;
  trackByAwb(awbCode: string): Promise<TrackingResponse>;
  handleNdr(awbCode: string, action: 're-attempt' | 'return', comments?: string): Promise<{ status: string }>;
  createReversePickup(input: CreateShipmentInput): Promise<CreatedShipmentResult & { awbCode: string }>;
}
