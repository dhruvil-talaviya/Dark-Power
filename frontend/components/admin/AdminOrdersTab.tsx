'use client';

import { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Search,
  RefreshCw,
  FileText,
  Truck,
  PackageCheck,
  CreditCard,
  StickyNote,
  RotateCcw,
  Eye,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  Download,
  Send,
  ShieldAlert,
  User,
} from 'lucide-react';
import { apiDownload, apiFetch, formatINR } from '@/lib/api';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

const ORDER_STATUS_LIST = [
  { value: 'Order Placed', label: 'Order Placed' },
  { value: 'Payment Confirmed', label: 'Payment Confirmed' },
  { value: 'Processing', label: 'Processing' },
  { value: 'Packed', label: 'Packed' },
  { value: 'Ready for Pickup', label: 'Ready for Pickup' },
  { value: 'Shipped', label: 'Shipped' },
  { value: 'In Transit', label: 'In Transit' },
  { value: 'Out for Delivery', label: 'Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'Return Requested', label: 'Return Requested' },
  { value: 'Returned', label: 'Returned' },
  { value: 'Refunded', label: 'Refunded' },
];

const ORDER_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Order Stages' },
  ...ORDER_STATUS_LIST,
];

const PAYMENT_FILTER_OPTIONS = [
  { value: '', label: 'All Payment States' },
  { value: 'paid', label: 'Paid' },
  { value: 'pending', label: 'Payment Pending' },
  { value: 'failed', label: 'Payment Failed' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'partially_refunded', label: 'Partially Refunded' },
];

interface OrderItemSummary {
  _id?: string;
  productName?: string;
  packSize?: string;
  sku?: string;
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  createdAt: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  pricing: {
    subtotal?: number;
    discount?: number;
    shippingCharge?: number;
    taxAmount?: number;
    totalAmount: number;
  };
  shippingAddress: {
    fullName: string;
    mobile?: string;
    houseNumber?: string;
    street?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items?: OrderItemSummary[];
  internalNotes?: Array<{ note?: string; authorName?: string; createdAt?: string }>;
}

interface ShipmentRecord {
  _id?: string;
  awbCode?: string;
  courierName?: string;
  status?: string;
}

function getStatusBadgeStyle(status: string): string {
  const s = status.toLowerCase();
  if (s === 'delivered' || s === 'paid') {
    return 'bg-[#FFDEC1] text-[#472807] border-[#946B4A]/40';
  }
  if (s === 'cancelled' || s === 'failed' || s === 'returned' || s === 'refunded') {
    return 'bg-[#FF8AA2]/25 text-[#7A2326] border-[#7A2326]/30';
  }
  if (s === 'shipped' || s === 'in transit' || s === 'out for delivery') {
    return 'bg-[#F8EAE1] text-[#7A2326] border-[#E3BE9E]';
  }
  return 'bg-[#FFF5EC] text-[#946B4A] border-[#E3BE9E]';
}

export function AdminOrdersTab() {
  const { showToast } = useAdminToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [shipment, setShipment] = useState<ShipmentRecord | null>(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    setPage(1);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter) qs.set('orderStatus', statusFilter);
      if (paymentFilter) qs.set('paymentStatus', paymentFilter);

      const res = await apiFetch<{ orders: OrderRecord[] }>(`/admin/orders?${qs.toString()}`, {
        isAdmin: true,
      });
      setOrders(res.orders || []);
    } catch (err) {
      showToast((err as Error).message || 'Could not load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, paymentFilter]);

  const pageCount = Math.max(1, Math.ceil(orders.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedOrders = orders.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openOrderDetail = async (id: string) => {
    try {
      const res = await apiFetch<{ order: OrderRecord; shipment: ShipmentRecord | null }>(
        `/admin/orders/${id}`,
        { isAdmin: true }
      );
      setSelectedOrder(res.order);
      setShipment(res.shipment || null);
      setNextStatus(res.order.orderStatus);
      setStatusNote('');
      setNoteInput('');
    } catch (err) {
      showToast((err as Error).message || 'Could not open order details.', 'error');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !nextStatus) return;
    setBusyAction(true);
    try {
      await apiFetch(`/admin/orders/${selectedOrder._id}/status`, {
        method: 'PATCH',
        isAdmin: true,
        body: JSON.stringify({ status: nextStatus, note: statusNote }),
      });
      showToast('Order stage updated.', 'success');
      await openOrderDetail(selectedOrder._id);
      fetchOrders();
    } catch (err) {
      showToast((err as Error).message || 'Failed to update order stage.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedOrder || !noteInput.trim()) return;
    setBusyAction(true);
    try {
      await apiFetch(`/admin/orders/${selectedOrder._id}/notes`, {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({ note: noteInput.trim() }),
      });
      showToast('Internal note added.', 'success');
      setNoteInput('');
      await openOrderDetail(selectedOrder._id);
    } catch (err) {
      showToast((err as Error).message || 'Could not save internal note.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleProcessRefund = async () => {
    if (!selectedOrder) return;
    setBusyAction(true);
    try {
      await apiFetch(`/admin/orders/${selectedOrder._id}/refund`, {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({ reason: 'Refunded by administrator' }),
      });
      showToast('Refund triggered and recorded.', 'success');
      await openOrderDetail(selectedOrder._id);
      fetchOrders();
    } catch (err) {
      showToast((err as Error).message || 'Refund request failed.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const runShiprocketAction = async (
    endpoint: 'create' | 'pickup' | 'documents' | 'sync' | 'ndr' | 'reverse-pickup',
    label: string
  ) => {
    if (!selectedOrder) return;
    setBusyAction(true);
    try {
      await apiFetch(`/admin/orders/${selectedOrder._id}/shipping/${endpoint}`, {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({}),
      });
      showToast(`${label} completed.`, 'success');
      await openOrderDetail(selectedOrder._id);
      fetchOrders();
    } catch (err) {
      showToast((err as Error).message || `${label} failed.`, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const downloadInvoice = async (orderId: string, orderNumber: string) => {
    try {
      await apiDownload(`/admin/orders/${orderId}/invoice`, {
        isAdmin: true,
        filename: `maison-tamra-invoice-${orderNumber}.pdf`,
      });
    } catch (err) {
      showToast((err as Error).message || 'Could not download the invoice.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#E3BE9E]">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#472807] font-semibold">
                Orders & Dispatch Manager
              </h2>
              <p className="text-xs text-[#946B4A] mt-0.5">
                Inspect customer purchases, update dispatch stages, download GST invoices, and schedule Shiprocket courier pickups.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchOrders}
            className="inline-flex items-center gap-2 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-4 py-2 text-xs font-semibold text-[#472807] transition self-start lg:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Orders
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-5">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Search Order / Customer
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#946B4A] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fetchOrders();
                }}
                placeholder="Order #, customer name, or phone..."
                className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 pl-10 pr-24 py-2.5 text-sm text-[#472807] placeholder:text-[#946B4A]/60 focus:outline-none focus:border-[#7A2326]"
              />
              <button
                type="button"
                onClick={fetchOrders}
                className="absolute right-1.5 rounded-lg bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-3 py-1.5 text-xs font-semibold transition"
              >
                Search
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Order Stage
            </label>
            <LuxurySelect
              variant="field"
              value={statusFilter}
              onChange={setStatusFilter}
              options={ORDER_STATUS_FILTER_OPTIONS}
              ariaLabel="Filter by order stage"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Payment Status
            </label>
            <LuxurySelect
              variant="field"
              value={paymentFilter}
              onChange={setPaymentFilter}
              options={PAYMENT_FILTER_OPTIONS}
              ariaLabel="Filter by payment state"
            />
          </div>
        </div>
      </div>

      {/* Mobile Order Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            No orders found yet.
          </div>
        ) : (
          pagedOrders.map((order) => (
            <div
              key={`mob-${order._id}`}
              className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[#472807]">#{order.orderNumber}</p>
                  <p className="text-[11px] text-[#946B4A]">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <span className="font-bold text-sm text-[#472807]">
                  {formatINR(order.pricing?.totalAmount || 0)}
                </span>
              </div>
              <div className="text-xs text-[#472807]">
                <p className="font-medium">
                  {order.shippingAddress?.fullName || order.customerName}
                </p>
                <p className="text-[11px] text-[#946B4A]">
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} •{' '}
                  {order.shippingAddress?.mobile || order.customerPhone}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E3BE9E]/60">
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeStyle(
                      order.orderStatus
                    )}`}
                  >
                    <Clock className="w-3 h-3" />
                    {order.orderStatus}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${getStatusBadgeStyle(
                      order.paymentStatus
                    )}`}
                  >
                    <CreditCard className="w-3 h-3" />
                    {order.paymentStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openOrderDetail(order._id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#472807] text-[#FFDEC1] px-3.5 py-1.5 text-xs font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Inspect
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Orders Table */}
      <div className="hidden md:block bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFF5EC] border-b border-[#E3BE9E] text-[11px] font-semibold uppercase tracking-wider text-[#946B4A]">
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Customer & City</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Order Stage</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3BE9E]/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#946B4A]">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#946B4A]">
                    No orders found yet.
                  </td>
                </tr>
              ) : (
                pagedOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-[#FFF5EC]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#472807]">#{order.orderNumber}</p>
                      <p className="text-[11px] text-[#946B4A]">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#472807]">
                        {order.shippingAddress?.fullName || order.customerName}
                      </p>
                      <p className="text-[11px] text-[#946B4A]">
                        {order.shippingAddress?.city}, {order.shippingAddress?.state} •{' '}
                        {order.shippingAddress?.mobile || order.customerPhone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#472807]">
                      {formatINR(order.pricing?.totalAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                          order.orderStatus
                        )}`}
                      >
                        <Clock className="w-3 h-3" />
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${getStatusBadgeStyle(
                          order.paymentStatus
                        )}`}
                      >
                        <CreditCard className="w-3 h-3" />
                        {order.paymentStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDetail(order._id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-3.5 py-1.5 text-xs font-semibold transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminPagination
        page={safePage}
        pageCount={pageCount}
        totalItems={orders.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {selectedOrder && (
        <div className="bg-[#FFFDF9] border border-[#946B4A] rounded-2xl p-6 shadow-md space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E3BE9E]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#472807] font-semibold">
                  Order #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#946B4A]">
                  Placed on{' '}
                  {new Date(selectedOrder.createdAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadInvoice(selectedOrder._id, selectedOrder.orderNumber)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3.5 py-1.5 text-xs font-semibold text-[#472807] transition"
              >
                <Download className="w-3.5 h-3.5" />
                GST Invoice PDF
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E3BE9E] px-3 py-1.5 text-xs font-semibold text-[#7A2326] hover:bg-[#FF8AA2]/20 transition"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-[#FFF5EC]/70 border border-[#E3BE9E] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[#7A2326] font-semibold text-xs uppercase tracking-wider">
                <MapPin className="w-4 h-4" />
                Delivery Address & Buyer
              </div>
              <div className="text-xs text-[#472807] space-y-1">
                <p className="font-semibold text-sm flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#946B4A]" />
                  {selectedOrder.shippingAddress?.fullName || selectedOrder.customerName}
                </p>
                <p className="text-[#946B4A]">
                  {selectedOrder.shippingAddress?.mobile || selectedOrder.customerPhone}
                </p>
                {selectedOrder.customerEmail && (
                  <p className="text-[#946B4A]">{selectedOrder.customerEmail}</p>
                )}
                <p className="pt-1 leading-relaxed">
                  {[selectedOrder.shippingAddress?.houseNumber, selectedOrder.shippingAddress?.street]
                    .filter(Boolean)
                    .join(', ')}
                  {selectedOrder.shippingAddress?.landmark
                    ? `, Near ${selectedOrder.shippingAddress.landmark}`
                    : ''}
                  <br />
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} —{' '}
                  {selectedOrder.shippingAddress?.pincode}
                </p>
              </div>
            </div>

            <div className="bg-[#FFF5EC]/70 border border-[#E3BE9E] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-[#7A2326] font-semibold text-xs uppercase tracking-wider">
                <FileText className="w-4 h-4" />
                Ordered Boxes ({selectedOrder.items?.length || 0})
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="flex items-center justify-between text-xs border-b border-[#E3BE9E]/50 pb-1.5"
                  >
                    <div>
                      <p className="font-medium text-[#472807]">{item.productName}</p>
                      <p className="text-[11px] text-[#946B4A]">
                        {item.packSize} • Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-[#472807]">
                      {formatINR(item.lineTotal || (item.unitPrice || 0) * (item.quantity || 1))}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-[#E3BE9E] flex items-center justify-between text-xs">
                <span className="text-[#946B4A] font-medium">Grand Total</span>
                <span className="text-base font-bold text-[#472807]">
                  {formatINR(selectedOrder.pricing?.totalAmount || 0)}
                </span>
              </div>
            </div>

            <div className="bg-[#FFF5EC]/70 border border-[#E3BE9E] rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#7A2326] font-semibold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                Update Fulfillment Stage
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#472807] mb-1">
                  Current / Next Stage
                </label>
                <LuxurySelect
                  variant="field"
                  value={nextStatus}
                  onChange={setNextStatus}
                  options={ORDER_STATUS_LIST}
                  ariaLabel="Next order status"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#472807] mb-1">
                  Stage Note for Customer Timeline (Optional)
                </label>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g., Dispatched with cooling pack"
                  className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFFDF9] px-3 py-2 text-xs text-[#472807]"
                />
              </div>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleUpdateStatus}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] py-2.5 px-4 text-xs font-semibold transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Save Stage Update
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="border border-[#E3BE9E] rounded-2xl p-4 space-y-3 bg-[#FFFDF9]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#472807] font-semibold text-sm">
                  <Truck className="w-4 h-4 text-[#7A2326]" />
                  Shiprocket Dispatch & Tracking
                </div>
                {shipment?.awbCode && (
                  <span className="rounded-full bg-[#FFDEC1] px-2.5 py-0.5 text-[11px] font-semibold text-[#472807]">
                    AWB: {shipment.awbCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#946B4A]">
                {shipment
                  ? `Courier: ${shipment.courierName || 'Assigned'} • Status: ${shipment.status || 'Synced'}`
                  : 'Create a Shiprocket shipment once boxes are packed and ready for courier pickup.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('create', 'Create shipment')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                >
                  Create Shipment
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('pickup', 'Schedule pickup')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                >
                  Schedule Pickup
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('documents', 'Generate label/manifest')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                >
                  Label & Manifest
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('sync', 'Sync tracking')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                >
                  Sync Tracking
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('ndr', 'Trigger NDR follow-up')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#7A2326] transition"
                >
                  Handle NDR
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => runShiprocketAction('reverse-pickup', 'Create reverse pickup')}
                  className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#7A2326] transition"
                >
                  Reverse Pickup
                </button>
              </div>
            </div>

            <div className="border border-[#E3BE9E] rounded-2xl p-4 space-y-3 bg-[#FFFDF9]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#472807] font-semibold text-sm">
                  <StickyNote className="w-4 h-4 text-[#7A2326]" />
                  Team Notes & Refund Action
                </div>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleProcessRefund}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#7A2326] hover:bg-[#472807] text-[#FFDEC1] px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Issue Refund
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Write an internal note visible only to admins..."
                  className="flex-1 rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3 py-2 text-xs text-[#472807]"
                />
                <button
                  type="button"
                  disabled={busyAction || !noteInput.trim()}
                  onClick={handleAddNote}
                  className="inline-flex items-center gap-1 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-4 py-2 text-xs font-semibold transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Save
                </button>
              </div>

              {selectedOrder.internalNotes && selectedOrder.internalNotes.length > 0 ? (
                <ul className="space-y-1.5 max-h-24 overflow-y-auto text-xs text-[#472807]">
                  {selectedOrder.internalNotes.map((n, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg bg-[#FFF5EC] border border-[#E3BE9E]/60 px-3 py-1.5 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-[#946B4A] shrink-0 mt-0.5" />
                      <span>{n.note}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-[#946B4A] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  No internal notes added yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
