'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

const DEFAULT_INQUIRY_SUBJECTS = [
  'Order & Delivery Concierge',
  'Vanilla / Mango / Rose Tasting Inquiry',
  'Bulk Tasting Orders',
  'Corporate & Festive Gifting',
  'Press & Media',
];

export default function ContactPage() {
  const { settings, showToast } = useStore();
  const subjectOptions = useMemo(() => {
    const configured = (settings?.inquirySubjects || [])
      .map((item) => item.trim())
      .filter(Boolean);
    return configured.length > 0 ? configured : DEFAULT_INQUIRY_SUBJECTS;
  }, [settings?.inquirySubjects]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(subjectOptions[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!subjectOptions.includes(subject)) {
      setSubject(subjectOptions[0] || DEFAULT_INQUIRY_SUBJECTS[0]);
    }
  }, [subjectOptions, subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      showToast('Please enter your full name.', 'error');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (!INDIAN_MOBILE_PATTERN.test(trimmedPhone)) {
      showToast('Enter a valid 10-digit Indian mobile number.', 'error');
      return;
    }
    if (trimmedMessage.length < 10) {
      showToast('Please enter at least 10 characters in your message.', 'error');
      return;
    }

    setSending(true);
    try {
      await apiFetch('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          subject: subject.trim(),
          message: trimmedMessage,
        }),
      });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      showToast('Your message has been received by our concierge');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send inquiry', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="luxury-container py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 lg:gap-12">
      <div className="lg:col-span-5 space-y-5 sm:space-y-6">
        <p className="text-xs uppercase tracking-[0.25em] text-[#946B4A] font-semibold">Concierge</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#472807]">Connect With Dark Power</h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          For flavor inquiries, chilled pan-India delivery updates, or order assistance, our atelier
          concierge responds within one business day.
        </p>

        <div className="space-y-4 pt-4 text-sm text-[#472807]">
          <p className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#946B4A] mt-1 shrink-0" />
            <span>
              {settings?.atelierAddress ||
                'Atelier 14, Kala Ghoda Heritage Precinct, Fort, Mumbai 400001'}
            </span>
          </p>
          <p className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-[#946B4A] shrink-0" />
            <span>{settings?.contactPhone || '+91 22 4890 2710'}</span>
          </p>
          <p className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-[#946B4A] shrink-0" />
            <span>{settings?.contactEmail || 'concierge@darkpower.in'}</span>
          </p>
          <p className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-[#946B4A] shrink-0" />
            <span>{settings?.supportHours || 'Mon–Sat, 10:00 AM – 7:00 PM IST'}</span>
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-5 sm:p-8 space-y-4 shadow-sm"
      >
        <h2 className="font-serif text-2xl text-[#472807]">Send an Inquiry</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-4 py-3 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
          />
          <input
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-4 py-3 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="tel"
            required
            minLength={10}
            maxLength={10}
            pattern="[6-9][0-9]{9}"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="px-4 py-3 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
          />
          <LuxurySelect
            variant="field"
            value={subject}
            onChange={setSubject}
            ariaLabel="Inquiry Subject"
            options={subjectOptions.map((item) => ({ value: item, label: item }))}
          />
        </div>
        <textarea
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          placeholder="How may our chocolatiers assist you?"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-4 py-3 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
        />
        <button
          type="submit"
          disabled={sending}
          className="w-full sm:w-auto px-8 py-3.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors"
        >
          {sending ? 'Dispatching...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}
