'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { Address } from '@/types';
import { API_BASE_URL, apiFetch, formatINR } from '@/lib/api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    google?: {
      maps?: {
        places?: {
          Autocomplete: new (
            input: HTMLInputElement,
            opts?: Record<string, unknown>
          ) => {
            addListener: (event: string, cb: () => void) => void;
            getPlace: () => {
              address_components?: Array<{
                long_name: string;
                short_name: string;
                types: string[];
              }>;
              formatted_address?: string;
            };
          };
        };
      };
    };
  }
}

interface CreatedOrderResponse {
  order: {
    _id: string;
    orderNumber: string;
    invoiceNumber: string;
    pricing: { totalAmount: number };
    orderStatus: string;
    paymentStatus: string;
  };
  paymentMethod: 'razorpay' | 'cod';
  razorpay: {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    mode: 'sandbox' | 'live';
  } | null;
}

export default function CheckoutPage() {
  const { user, cart, settings, refreshCart, showToast } = useStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  // Step 1: Customer Info
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Step 2: Delivery Address
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [pincode, setPincode] = useState('');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressType, setAddressType] = useState<'Home' | 'Work' | 'Gift' | 'Other'>('Home');

  // Step 3: Delivery Method
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [serviceability, setServiceability] = useState<{
    serviceable: boolean;
    message: string;
    estimatedDeliveryDate: string;
    couriers: Array<{ courierName: string; rate: number; etd: string }>;
  } | null>(null);
  const [selectedCourier, setSelectedCourier] = useState('');
  const [giftNote, setGiftNote] = useState('');

  // Step 4 & 5: Payment & Confirmation
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<CreatedOrderResponse['order'] | null>(null);
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    orderNumber: string;
    razorpayOrderId: string;
    amount: number;
  } | null>(null);
  const [sandboxMethod, setSandboxMethod] = useState<'upi' | 'card' | 'netbanking' | 'wallet'>('upi');

  const streetInputRef = React.useRef<HTMLInputElement | null>(null);
  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const hasMapsKey = Boolean(mapsApiKey && !mapsApiKey.includes('your_google_maps'));

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone || '');
      apiFetch<Address[]>('/account/addresses')
        .then((addrs) => {
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          if (def) {
            setFullName(def.fullName);
            setMobile(def.mobile);
            setPincode(def.pincode);
            setStateName(def.state);
            setCity(def.city);
            setHouseNumber(def.houseNumber);
            setStreet(def.street);
            setLandmark(def.landmark || '');
            setAddressType(def.addressType);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const initMapsAutocomplete = () => {
    if (!streetInputRef.current || !window.google?.maps?.places) return;
    const ac = new window.google.maps.places.Autocomplete(streetInputRef.current, {
      componentRestrictions: { country: 'in' },
      fields: ['address_components', 'formatted_address'],
    });
    ac.addListener('place_changed', () => {
      const place = ac.getPlace();
      if (place.formatted_address) setStreet(place.formatted_address);
      for (const comp of place.address_components || []) {
        if (comp.types.includes('postal_code')) setPincode(comp.long_name);
        if (comp.types.includes('locality')) setCity(comp.long_name);
        if (comp.types.includes('administrative_area_level_1')) setStateName(comp.long_name);
      }
    });
  };

  const checkServiceability = async () => {
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      showToast('Please enter a valid 6-digit Indian PIN code', 'error');
      return false;
    }
    try {
      const data = await apiFetch<{
        serviceable: boolean;
        city: string;
        state: string;
        message: string;
        estimatedDeliveryDate: string;
        couriers: Array<{ courierName: string; rate: number; etd: string }>;
      }>(`/shipping/serviceability?pincode=${pincode.trim()}&weight=${cart.totalWeightKg || 0.5}`);

      setServiceability(data);
      if (data.city && !city) setCity(data.city);
      if (data.state && !stateName) setStateName(data.state);
      if (data.couriers?.[0]) setSelectedCourier(data.couriers[0].courierName);
      return data.serviceable;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Serviceability lookup failed', 'error');
      return false;
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(customerPhone.trim())) {
      showToast('Enter a valid 10-digit Indian mobile number', 'error');
      return;
    }
    if (!fullName) setFullName(customerName);
    if (!mobile) setMobile(customerPhone);
    setStep(2);
  };

  const handleStep2Next = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      showToast('Enter a valid 10-digit delivery mobile number', 'error');
      return;
    }
    const ok = await checkServiceability();
    if (ok) setStep(3);
  };

  const handleDeliveryChange = async (method: 'standard' | 'express') => {
    setDeliveryMethod(method);
    await refreshCart(method);
  };

  const handlePlaceOrder = async () => {
    setProcessing(true);
    try {
      const payload = {
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: {
          fullName,
          mobile,
          pincode,
          state: stateName,
          city,
          houseNumber,
          street,
          landmark,
          addressType,
        },
        deliveryMethod,
        courierPreference: selectedCourier,
        paymentMethod,
        couponCode: cart.couponCode,
        giftNote,
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
          giftMessage: i.giftMessage,
        })),
      };

      const res = await apiFetch<CreatedOrderResponse>('/checkout/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.paymentMethod === 'cod') {
        setConfirmedOrder(res.order);
        setStep(5);
        await refreshCart();
        return;
      }

      if (!res.razorpay) {
        throw new Error('Failed to initialize Razorpay order');
      }

      // If live Razorpay Checkout SDK is available and mode is live (or real test key configured)
      const isRealKey =
        res.razorpay.keyId &&
        !res.razorpay.keyId.includes('replace_with') &&
        !res.razorpay.keyId.includes('sandbox');

      if (window.Razorpay && isRealKey) {
        const rzp = new window.Razorpay({
          key: res.razorpay.keyId,
          amount: res.razorpay.amount,
          currency: res.razorpay.currency,
          name: 'Dark Power',
          description: `Order ${res.order.orderNumber}`,
          order_id: res.razorpay.orderId,
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: { color: '#472807' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await apiFetch('/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: res.order._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            setConfirmedOrder({ ...res.order, paymentStatus: 'paid' });
            setStep(5);
            await refreshCart();
          },
          modal: {
            ondismiss: async () => {
              await apiFetch('/payments/razorpay/fail', {
                method: 'POST',
                body: JSON.stringify({
                  orderId: res.order._id,
                  reason: 'Payment modal dismissed by customer',
                }),
              }).catch(() => {});
              showToast('Payment was cancelled. You may retry anytime.', 'error');
            },
          },
        });
        rzp.open();
      } else {
        // Open interactive Sandbox Razorpay simulator
        setSandboxModal({
          orderId: res.order._id,
          orderNumber: res.order.orderNumber,
          razorpayOrderId: res.razorpay.orderId,
          amount: res.order.pricing.totalAmount,
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleSandboxOutcome = async (outcome: 'paid' | 'failed') => {
    if (!sandboxModal) return;
    setProcessing(true);
    try {
      const res = await apiFetch<{ order: CreatedOrderResponse['order'] }>(
        '/payments/razorpay/sandbox-complete',
        {
          method: 'POST',
          body: JSON.stringify({
            orderId: sandboxModal.orderId,
            razorpayOrderId: sandboxModal.razorpayOrderId,
            outcome,
            method: sandboxMethod,
          }),
        }
      );
      setSandboxModal(null);
      if (outcome === 'failed') {
        showToast('Sandbox payment marked as failed. Please try again.', 'error');
        return;
      }
      setConfirmedOrder(res.order);
      setStep(5);
      await refreshCart();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment error', 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (!settings?.storefrontControls?.enableCart && step !== 5) {
    return (
      <div className="luxury-container py-20 text-center space-y-5 max-w-lg mx-auto">
        <Package className="w-10 h-10 text-[#946B4A] mx-auto" />
        <h1 className="font-serif text-3xl text-[#472807]">Online Checkout Disabled</h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          Shopping bag and online checkout are currently paused by store administration. Explore our products or enquire directly via Contact or WhatsApp.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/products"
            className="px-7 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Explore Products
          </Link>
          <Link
            href="/contact"
            className="px-7 py-3 border border-[#7A2326] text-[#7A2326] rounded-full text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Contact Us
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0 && step !== 5) {
    return (
      <div className="luxury-container py-20 text-center space-y-5">
        <Package className="w-10 h-10 text-[#946B4A] mx-auto" />
        <h1 className="font-serif text-3xl text-[#472807]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#946B4A]">
          Select your handcrafted Belgian dates chocolates before proceeding to checkout.
        </p>
        <Link
          href="/products"
          className="inline-block px-8 py-3.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.2em]"
        >
          Explore Chocolates
        </Link>
      </div>
    );
  }

  return (
    <div className="luxury-container py-8 sm:py-12">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {hasMapsKey && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&libraries=places`}
          strategy="lazyOnload"
          onLoad={initMapsAutocomplete}
        />
      )}

      {/* Stepper */}
      <div className="mb-8 sm:mb-10 pb-5 border-b border-[#E3BE9E]">
        <p className="text-xs uppercase tracking-[0.25em] text-[#946B4A] mb-2">
          Darkpower Checkout
        </p>
        <div className="flex flex-wrap gap-3 sm:gap-7 text-[11px] sm:text-xs uppercase tracking-[0.14em]">
          {[
            { num: 1, label: '1. Information' },
            { num: 2, label: '2. Address' },
            { num: 3, label: '3. Delivery' },
            { num: 4, label: '4. Payment' },
            { num: 5, label: '5. Confirmed' },
          ].map((s) => (
            <span
              key={s.num}
              className={`pb-1 border-b-2 ${
                step === s.num
                  ? 'border-[#472807] text-[#472807] font-semibold'
                  : step > s.num
                  ? 'border-[#946B4A] text-[#946B4A]'
                  : 'border-transparent text-[#946B4A]/50'
              }`}
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Flow */}
        <div className="lg:col-span-7">
          {step === 1 && (
            <form
              onSubmit={handleStep1Next}
              className="bg-white border border-[#E3BE9E] p-8 space-y-5"
            >
              <h2 className="font-serif text-2xl text-[#472807]">Step 1: Customer Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Email Address (For Invoice & Tracking)
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    10-Digit Mobile Number (India)
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.2em] hover:bg-[#946B4A]"
              >
                Continue to Delivery Address
              </button>
            </form>
          )}

          {step === 2 && (
            <form
              onSubmit={handleStep2Next}
              className="bg-white border border-[#E3BE9E] p-8 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#472807]">Step 2: Delivery Address</h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs underline text-[#946B4A]"
                >
                  Back
                </button>
              </div>

              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-wider text-[#946B4A]">
                    Saved Addresses
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => {
                          setFullName(addr.fullName);
                          setMobile(addr.mobile);
                          setPincode(addr.pincode);
                          setStateName(addr.state);
                          setCity(addr.city);
                          setHouseNumber(addr.houseNumber);
                          setStreet(addr.street);
                          setLandmark(addr.landmark || '');
                          setAddressType(addr.addressType);
                        }}
                        className="p-3 text-left border border-[#E3BE9E] hover:border-[#946B4A] text-xs space-y-1"
                      >
                        <p className="font-semibold text-[#472807]">
                          {addr.fullName} ({addr.addressType})
                        </p>
                        <p className="text-[#946B4A]">
                          {addr.houseNumber}, {addr.street}, {addr.city} - {addr.pincode}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Recipient Mobile
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="400001"
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Address Type
                  </label>
                  <select
                    value={addressType}
                    onChange={(e) =>
                      setAddressType(e.target.value as 'Home' | 'Work' | 'Gift' | 'Other')
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm bg-white"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Gift">Gift Recipient</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    House / Flat / Suite No.
                  </label>
                  <input
                    type="text"
                    required
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                    Street / Building / Area
                  </label>
                  <input
                    ref={streetInputRef}
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Start typing street address..."
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.2em] hover:bg-[#946B4A]"
              >
                Verify PIN Serviceability & Continue
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="bg-white border border-[#E3BE9E] p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#472807]">
                  Step 3: Delivery & Cold-Chain Shipping
                </h2>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs underline text-[#946B4A]"
                >
                  Edit Address
                </button>
              </div>

              {serviceability && (
                <div className="p-4 bg-[#FFDEC1] border border-[#E3BE9E] text-xs text-[#472807] flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#946B4A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{serviceability.message}</p>
                    <p className="text-[#946B4A] mt-1">
                      Delivering to {houseNumber}, {street}, {city}, {stateName} - {pincode}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <label
                  onClick={() => handleDeliveryChange('standard')}
                  className={`flex items-center justify-between p-4 border cursor-pointer ${
                    deliveryMethod === 'standard'
                      ? 'border-[#472807] bg-[#FFFDF9]'
                      : 'border-[#E3BE9E]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={deliveryMethod === 'standard'}
                      onChange={() => handleDeliveryChange('standard')}
                      className="accent-[#472807]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#472807]">
                        Standard Insulated Chilled Delivery
                      </p>
                      <p className="text-xs text-[#946B4A]">
                        {serviceability?.estimatedDeliveryDate
                          ? `Est. Arrival by ${serviceability.estimatedDeliveryDate}`
                          : '2–4 Business Days across India'}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">
                    {cart.subtotal - cart.discount >= (settings?.freeShippingThreshold ?? 1499)
                      ? 'Complimentary'
                      : formatINR(settings?.standardShippingCharge ?? 99)}
                  </span>
                </label>

                <label
                  onClick={() => handleDeliveryChange('express')}
                  className={`flex items-center justify-between p-4 border cursor-pointer ${
                    deliveryMethod === 'express'
                      ? 'border-[#472807] bg-[#FFFDF9]'
                      : 'border-[#E3BE9E]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={deliveryMethod === 'express'}
                      onChange={() => handleDeliveryChange('express')}
                      className="accent-[#472807]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#472807]">
                        Air Priority Express Cold-Chain
                      </p>
                      <p className="text-xs text-[#946B4A]">
                        Priority air dispatch with dual thermal gel packs (1–2 Business Days)
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatINR(settings?.expressShippingCharge ?? 199)}
                  </span>
                </label>
              </div>

              {serviceability?.couriers?.length ? (
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-[#946B4A] block">
                    Preferred Shiprocket Courier Partner
                  </label>
                  <select
                    value={selectedCourier}
                    onChange={(e) => setSelectedCourier(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm bg-white"
                  >
                    {serviceability.couriers.map((c) => (
                      <option key={c.courierName} value={c.courierName}>
                        {c.courierName} (Est. {c.etd})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
                  Order Gift Note / Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Include a ribbon card message or security gate instruction..."
                  className="w-full px-3.5 py-2 border border-[#E3BE9E] text-sm"
                />
              </div>

              <button
                type="button"
                onClick={() => setStep(4)}
                className="w-full py-3.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.2em] hover:bg-[#946B4A]"
              >
                Continue to Payment
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="bg-white border border-[#E3BE9E] p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#472807]">Step 4: Secure Payment</h2>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs underline text-[#946B4A]"
                >
                  Back
                </button>
              </div>

              <div className="space-y-3">
                <label
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`flex items-start gap-3 p-4 border cursor-pointer ${
                    paymentMethod === 'razorpay'
                      ? 'border-[#472807] bg-[#FFFDF9]'
                      : 'border-[#E3BE9E]'
                  }`}
                >
                  <input
                    type="radio"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="mt-1 accent-[#472807]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#472807] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#946B4A]" />
                      Razorpay Secure Checkout (UPI, Credit/Debit Cards, NetBanking, Wallets)
                    </p>
                    <p className="text-xs text-[#946B4A] mt-1">
                      Encrypted 256-bit payment verification with instant GST receipt.
                    </p>
                  </div>
                </label>

                {settings?.codEnabled && (
                  <label
                    onClick={() => setPaymentMethod('cod')}
                    className={`flex items-start gap-3 p-4 border cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#472807] bg-[#FFFDF9]'
                        : 'border-[#E3BE9E]'
                    }`}
                  >
                    <input
                      type="radio"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#472807]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#472807]">
                        Cash on Delivery (COD)
                      </p>
                      <p className="text-xs text-[#946B4A] mt-1">
                        Available up to {formatINR(settings.codMaxOrderValue || 5000)}.
                      </p>
                    </div>
                  </label>
                )}
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handlePlaceOrder}
                className="w-full py-4 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.22em] font-semibold hover:bg-[#946B4A] inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="w-4 h-4 text-[#946B4A]" />
                {processing
                  ? 'Initializing Secure Payment...'
                  : paymentMethod === 'cod'
                  ? `Place COD Order (${formatINR(cart.totalAmount)})`
                  : `Pay ${formatINR(cart.totalAmount)} via Razorpay`}
              </button>

              <p className="text-[11px] text-[#946B4A] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#946B4A]" />
                Server-verified pricing & cryptographic Razorpay signature check.
              </p>
            </div>
          )}

          {step === 5 && confirmedOrder && (
            <div className="bg-white border border-[#E3BE9E] p-8 sm:p-10 space-y-6">
              <div className="flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-8 h-8" />
                <div>
                  <p className="text-xs uppercase tracking-[0.2em]">Step 5: Order Confirmed</p>
                  <h2 className="font-serif text-3xl text-[#472807]">
                    Thank You, {customerName.split(' ')[0]}
                  </h2>
                </div>
              </div>

              <div className="p-5 bg-[#FFDEC1] border border-[#E3BE9E] space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#946B4A]">Order Number</span>
                  <strong className="text-[#472807]">{confirmedOrder.orderNumber}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#946B4A]">GST Invoice Number</span>
                  <span className="text-[#472807]">{confirmedOrder.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#946B4A]">Payment Status</span>
                  <span className="uppercase font-medium text-[#472807]">
                    {confirmedOrder.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#946B4A]">Total Amount</span>
                  <strong className="text-[#472807]">
                    {formatINR(confirmedOrder.pricing.totalAmount)}
                  </strong>
                </div>
              </div>

              <p className="text-sm text-[#946B4A] leading-relaxed">
                A confirmation email and tracking summary have been sent to{' '}
                <strong className="text-[#472807]">{customerEmail}</strong>. Our Mumbai atelier is
                now preparing your insulated dispatch.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={`/track-order?orderNumber=${encodeURIComponent(
                    confirmedOrder.orderNumber
                  )}&email=${encodeURIComponent(customerEmail)}`}
                  className="px-6 py-3 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2"
                >
                  <Truck className="w-4 h-4" /> Track Order
                </Link>
                {user && (
                  <a
                    href={`${API_BASE_URL}/account/orders/${confirmedOrder._id}/invoice`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-6 py-3 border border-[#472807] text-[#472807] text-xs uppercase tracking-[0.18em]"
                  >
                    Download GST Invoice
                  </a>
                )}
                <Link
                  href="/products"
                  className="px-6 py-3 border border-[#E3BE9E] text-[#946B4A] text-xs uppercase tracking-[0.18em]"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        {step !== 5 && (
          <aside className="lg:col-span-5">
            <div className="bg-[#FFDEC1] border border-[#E3BE9E] p-6 space-y-5 lg:sticky lg:top-32">
              <h3 className="font-serif text-xl text-[#472807] border-b border-[#E3BE9E] pb-3">
                Order Summary ({cart.items.length})
              </h3>
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {cart.items.map((item) => (
                  <div key={item.variantId} className="flex justify-between gap-3 text-sm">
                    <div>
                      <p className="font-medium text-[#472807]">
                        {item.productName} × {item.quantity}
                      </p>
                      <p className="text-xs text-[#946B4A]">{item.variantLabel}</p>
                    </div>
                    <span className="font-medium text-[#472807] shrink-0">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E3BE9E] pt-4 space-y-2 text-xs text-[#946B4A]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-[#472807]">{formatINR(cart.subtotal)}</span>
                </div>
                {cart.discount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Discount ({cart.couponCode})</span>
                    <span>-{formatINR(cart.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Insulated Shipping</span>
                  <span className="text-[#472807]">
                    {cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({cart.taxRatePercent}%)</span>
                  <span className="text-[#472807]">{formatINR(cart.taxAmount)}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E3BE9E] text-base font-semibold text-[#472807]">
                  <span>Total Payable</span>
                  <span>{formatINR(cart.totalAmount)}</span>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Interactive Razorpay Sandbox Modal (when RAZORPAY_MODE=sandbox) */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 bg-[#472807]/70 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full border border-[#946B4A] p-6 space-y-5 shadow-xl">
            <div className="bg-[#472807] text-[#FFFDF9] -m-6 mb-4 p-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#946B4A]">
                  Razorpay Sandbox Gateway
                </p>
                <p className="font-serif text-lg">Dark Power • {sandboxModal.orderNumber}</p>
              </div>
              <p className="text-lg font-semibold text-[#946B4A]">
                {formatINR(sandboxModal.amount)}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-[#946B4A]">
                Select Payment Instrument
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(['upi', 'card', 'netbanking', 'wallet'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSandboxMethod(m)}
                    className={`p-2.5 border uppercase tracking-wider ${
                      sandboxMethod === m
                        ? 'bg-[#472807] text-[#FFFDF9] border-[#472807]'
                        : 'border-[#E3BE9E] text-[#472807]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSandboxOutcome('paid')}
                className="w-full py-3 bg-emerald-800 text-white text-xs uppercase tracking-[0.18em] font-semibold hover:bg-emerald-900"
              >
                {processing ? 'Verifying Signature...' : 'Simulate Payment Success'}
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSandboxOutcome('failed')}
                className="w-full py-2.5 border border-red-700 text-red-700 text-xs uppercase tracking-[0.16em]"
              >
                Simulate Payment Failure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
