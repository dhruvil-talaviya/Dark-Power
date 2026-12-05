'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Download,
  ShieldCheck,
  ShieldBan,
  Eye,
  X,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
} from 'lucide-react';
import { apiDownload, apiFetch, formatINR } from '@/lib/api';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';

interface CustomerRecord {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  ordersCount?: number;
  totalSpent?: number;
  isBlocked?: boolean;
  createdAt?: string;
}

interface CustomerDetail {
  customer: CustomerRecord;
  orders: Array<{
    _id: string;
    orderNumber: string;
    orderStatus: string;
    createdAt?: string;
    pricing: { totalAmount: number };
  }>;
  addresses: Array<{
    _id: string;
    fullName?: string;
    houseNumber?: string;
    street?: string;
    city: string;
    state: string;
    pincode: string;
  }>;
}

export function AdminCustomersTab() {
  const { showToast } = useAdminToast();
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<CustomerDetail | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fetchCustomers = async () => {
    setLoading(true);
    setPage(1);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ customers: CustomerRecord[] }>(`/admin/customers${qs}`, {
        isAdmin: true,
      });
      setCustomers(res.customers || []);
    } catch (err) {
      showToast((err as Error).message || 'Could not load customer accounts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const pageCount = Math.max(1, Math.ceil(customers.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedCustomers = customers.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openCustomerDetail = async (id: string) => {
    try {
      const res = await apiFetch<CustomerDetail>(`/admin/customers/${id}`, { isAdmin: true });
      setSelectedDetail(res);
    } catch (err) {
      showToast((err as Error).message || 'Could not load customer profile.', 'error');
    }
  };

  const handleToggleBlock = async (customer: CustomerRecord) => {
    try {
      await apiFetch(`/admin/customers/${customer._id}/block`, {
        method: 'PATCH',
        isAdmin: true,
        body: JSON.stringify({ isBlocked: !customer.isBlocked }),
      });
      showToast(
        customer.isBlocked
          ? `${customer.name}'s account has been unblocked.`
          : `${customer.name}'s account has been blocked.`,
        'success'
      );
      fetchCustomers();
      if (selectedDetail?.customer._id === customer._id) {
        openCustomerDetail(customer._id);
      }
    } catch (err) {
      showToast((err as Error).message || 'Could not update account status.', 'error');
    }
  };

  const exportCustomers = async () => {
    try {
      await apiDownload('/admin/customers/export', {
        isAdmin: true,
        filename: 'maison-tamra-customers.csv',
      });
    } catch (err) {
      showToast((err as Error).message || 'Could not export customer accounts.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#E3BE9E]">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#472807] font-semibold">
                Customer Directory
              </h2>
              <p className="text-xs text-[#946B4A] mt-0.5">
                View registered customer accounts, total spend, saved delivery addresses, and block or unblock access.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={exportCustomers}
            className="inline-flex items-center gap-2 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-4 py-2 text-xs font-semibold transition self-start lg:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            Export Customer CSV
          </button>
        </div>

        <div className="pt-5">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
            Find Customer by Name, Email, or Phone
          </label>
          <div className="relative flex items-center max-w-xl">
            <Search className="w-4 h-4 text-[#946B4A] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') fetchCustomers();
              }}
              placeholder="Search customers..."
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 pl-10 pr-24 py-2.5 text-sm text-[#472807] placeholder:text-[#946B4A]/60 focus:outline-none focus:border-[#7A2326]"
            />
            <button
              type="button"
              onClick={fetchCustomers}
              className="absolute right-1.5 rounded-lg bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-3.5 py-1.5 text-xs font-semibold transition"
            >
              Search
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Customer Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            Loading customer directory...
          </div>
        ) : customers.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            No registered customers found.
          </div>
        ) : (
          pagedCustomers.map((c) => (
            <div
              key={`mob-${c._id}`}
              className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#472807] truncate">{c.name}</p>
                  <p className="text-[11px] text-[#946B4A] truncate">{c.email}</p>
                  {c.phone && <p className="text-[11px] text-[#946B4A]">{c.phone}</p>}
                </div>
                {c.isBlocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FF8AA2]/25 border border-[#7A2326]/30 px-2 py-0.5 text-[10px] font-semibold text-[#7A2326] shrink-0">
                    <ShieldBan className="w-3 h-3" /> Blocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDEC1] border border-[#946B4A]/30 px-2 py-0.5 text-[10px] font-semibold text-[#472807] shrink-0">
                    <ShieldCheck className="w-3 h-3 text-[#7A2326]" /> Active
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#E3BE9E]/60 text-xs">
                <span className="font-semibold text-[#472807]">
                  {formatINR(c.totalSpent || 0)}{' '}
                  <span className="font-normal text-[#946B4A]">
                    • {c.ordersCount || 0} {c.ordersCount === 1 ? 'order' : 'orders'}
                  </span>
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openCustomerDetail(c._id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] px-3 py-1 text-xs font-semibold text-[#472807]"
                  >
                    <Eye className="w-3 h-3" /> Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBlock(c)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#7A2326]/40 px-3 py-1 text-xs font-semibold text-[#7A2326]"
                  >
                    {c.isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Customer Table */}
      <div className="hidden md:block bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFF5EC] border-b border-[#E3BE9E] text-[11px] font-semibold uppercase tracking-wider text-[#946B4A]">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Orders & Spend</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3BE9E]/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#946B4A]">
                    Loading customer directory...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#946B4A]">
                    No registered customers found.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FFF5EC]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#472807]">{c.name}</p>
                      {c.createdAt && (
                        <p className="text-[11px] text-[#946B4A]">
                          Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#472807] space-y-0.5">
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#946B4A]" />
                        {c.email}
                      </p>
                      {c.phone && (
                        <p className="flex items-center gap-1.5 text-[#946B4A]">
                          <Phone className="w-3.5 h-3.5" />
                          {c.phone}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#472807]">{formatINR(c.totalSpent || 0)}</p>
                      <p className="text-[11px] text-[#946B4A]">
                        {c.ordersCount || 0} {c.ordersCount === 1 ? 'order' : 'orders'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      {c.isBlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FF8AA2]/25 border border-[#7A2326]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A2326]">
                          <ShieldBan className="w-3 h-3" />
                          Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDEC1] border border-[#946B4A]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#472807]">
                          <ShieldCheck className="w-3 h-3 text-[#7A2326]" />
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCustomerDetail(c._id)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(c)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            c.isBlocked
                              ? 'bg-[#472807] text-[#FFDEC1] hover:bg-[#7A2326]'
                              : 'border border-[#7A2326]/40 text-[#7A2326] hover:bg-[#FF8AA2]/20'
                          }`}
                        >
                          {c.isBlocked ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" /> Unblock
                            </>
                          ) : (
                            <>
                              <ShieldBan className="w-3.5 h-3.5" /> Block
                            </>
                          )}
                        </button>
                      </div>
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
        totalItems={customers.length}
        pageSize={pageSize}
        onPageChange={setPage}
        showWhenSinglePage
      />

      {selectedDetail && (
        <div className="bg-[#FFFDF9] border border-[#946B4A] rounded-2xl p-6 shadow-md space-y-5">
          <div className="flex justify-between items-center border-b border-[#E3BE9E] pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#472807] font-semibold">
                  {selectedDetail.customer.name} — Customer Profile
                </h3>
                <p className="text-xs text-[#946B4A]">
                  {selectedDetail.customer.email}
                  {selectedDetail.customer.phone ? ` • ${selectedDetail.customer.phone}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="inline-flex items-center gap-1 rounded-full border border-[#E3BE9E] px-3 py-1.5 text-xs font-semibold text-[#7A2326] hover:bg-[#FF8AA2]/20 transition"
            >
              <X className="w-3.5 h-3.5" />
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-[#FFF5EC]/70 border border-[#E3BE9E] rounded-2xl p-4 space-y-2.5">
              <p className="font-semibold text-[#7A2326] uppercase tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                Order History ({selectedDetail.orders.length})
              </p>
              {selectedDetail.orders.length === 0 ? (
                <p className="text-[#946B4A]">No orders placed yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDetail.orders.map((o) => (
                    <div
                      key={o._id}
                      className="flex items-center justify-between rounded-xl bg-[#FFFDF9] border border-[#E3BE9E]/70 px-3 py-2"
                    >
                      <span className="font-medium text-[#472807]">
                        #{o.orderNumber} • <span className="text-[#946B4A]">{o.orderStatus}</span>
                      </span>
                      <span className="font-semibold text-[#472807]">
                        {formatINR(o.pricing.totalAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FFF5EC]/70 border border-[#E3BE9E] rounded-2xl p-4 space-y-2.5">
              <p className="font-semibold text-[#7A2326] uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Saved Delivery Addresses ({selectedDetail.addresses.length})
              </p>
              {selectedDetail.addresses.length === 0 ? (
                <p className="text-[#946B4A]">No saved addresses on file.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDetail.addresses.map((a) => (
                    <div
                      key={a._id}
                      className="rounded-xl bg-[#FFFDF9] border border-[#E3BE9E]/70 px-3 py-2 text-[#472807]"
                    >
                      {(a.houseNumber || a.street) && (
                        <p className="font-medium">
                          {[a.houseNumber, a.street].filter(Boolean).join(', ')}
                        </p>
                      )}
                      <p className="text-[#946B4A]">
                        {a.city}, {a.state} — {a.pincode}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
