import { useEffect, useMemo, useState } from 'react';
import {
  Save, Store, Mail, Truck, Share2, Sparkles, Image as ImageIcon, Upload, QrCode, RotateCcw, Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner } from '../components/ui';
import { notifyRealtimeUpdate } from '../utils/realtime';

// Each section: id, title, icon, description, fields: [key, label, placeholder/hint, type]
const SECTIONS = [
  {
    id: 'brand', title: 'Brand', icon: Store,
    desc: 'Your store name and logo, shown in the header, footer, emails and admin.',
    fields: [
      ['store_name', 'Store name', 'Mahesh Organics', 'text'],
      ['store_logo', 'Store logo', 'Transparent PNG · wide ~240×80', 'image'],
    ],
  },
  {
    id: 'contact', title: 'Contact', icon: Mail,
    desc: 'Shown on the Contact page. Messages from the contact form are emailed to the inbox address.',
    fields: [
      ['store_contact_email', 'Contact email', 'support@maheshorganics.com', 'email'],
      ['store_contact_phone', 'Contact phone', '+91 98765 43210', 'text'],
      ['store_address', 'Address', 'Thoothukudi, Tamil Nadu, India', 'text'],
      ['store_contact_to', 'Message inbox (Contact Us emails go here)', 'you@gmail.com', 'email'],
    ],
  },
  {
    id: 'shipping', title: 'Announcement & shipping', icon: Truck,
    desc: 'The green bar at the top of the store, and your delivery charges.',
    fields: [
      ['store_announcement', 'Top announcement bar (leave empty to hide)', 'FREE SHIPPING OVER ₹1999 · …', 'text'],
      ['store_free_shipping_min', 'Free shipping over (₹)', '1999', 'number'],
      ['store_base_shipping', 'Flat shipping fee (₹)', '79', 'number'],
    ],
  },
  {
    id: 'social', title: 'Social & WhatsApp', icon: Share2,
    desc: 'Links in the footer and the WhatsApp chat button. Leave a field empty to hide it.',
    fields: [
      ['store_instagram', 'Instagram URL', 'https://instagram.com/…', 'text'],
      ['store_facebook', 'Facebook URL', 'https://facebook.com/…', 'text'],
      ['store_twitter', 'Twitter / X URL', 'https://x.com/…', 'text'],
      ['store_whatsapp', 'WhatsApp number (with country code, no +)', '919876543210', 'text'],
    ],
  },
  {
    id: 'homepage', title: 'Homepage text', icon: Sparkles,
    desc: 'The hero section and brand-story quote on the homepage.',
    fields: [
      ['landing_hero_eyebrow', 'Small label above the headline', 'Mahesh Organics — Wood-Pressed Oils', 'text'],
      ['landing_hero_title', 'Headline — line 1', 'Pure. Natural. Wood-Pressed.', 'text'],
      ['landing_hero_accent', 'Headline — line 2 (coloured)', 'Oils the traditional way.', 'text'],
      ['landing_hero_subtitle', 'Subtitle', 'Cold-pressed groundnut, gingelly and coconut oils…', 'textarea'],
      ['landing_hero_cta', 'Button text', 'Shop Oils', 'text'],
      ['landing_hero_cta_link', 'Button link', '/shop', 'text'],
      ['landing_story_quote', 'Brand-story quote', 'Our mission is to bring pure oils back to every kitchen…', 'textarea'],
    ],
  },
  {
    id: 'images', title: 'Homepage images', icon: ImageIcon,
    desc: 'Upload or paste an image URL. The preview shows the exact frame used on the homepage. Leave empty to use the built-in default photo. Category photos are changed in Admin → Categories; product photos in Admin → Products.',
    fields: [
      ['landing_img_hero', 'Hero image (top of homepage)', 'Landscape 4:3 · 1600×1200', 'image', '4/3'],
      ['landing_img_intro', '“From seed to bottle” image', 'Portrait 4:5 · 1000×1250', 'image', '4/5'],
      ['landing_img_men', '“Why wood-pressed” image', 'Portrait 4:5 · 1000×1250', 'image', '4/5'],
      ['landing_img_newarrival', '“Fresh batch” banner image', 'Landscape 16:9 · 1920×1080', 'image', '16/9'],
    ],
  },
  {
    id: 'payment', title: 'Online payment', icon: QrCode,
    desc: 'Customers pay by UPI / QR and upload proof; you approve the order. Leave UPI ID empty to turn online payment off.',
    fields: [
      ['upi_id', 'UPI ID', 'your-upi-id@bank', 'text'],
      ['upi_payee_name', 'Payee name shown to customer', 'Mahesh Organics', 'text'],
      ['upi_qr_image', 'Custom QR image (optional — auto-generated with the amount if empty)', 'Square · 600×600', 'image'],
      ['bank_account_name', 'Bank account holder name (optional)', 'Mahesh Organics', 'text'],
      ['bank_account_number', 'Bank account number (optional)', '1234567890', 'text'],
      ['bank_ifsc', 'Bank IFSC (optional)', 'HDFC0001234', 'text'],
      ['bank_name', 'Bank name (optional)', 'HDFC Bank', 'text'],
    ],
  },
];

const FIELD_KEYS = SECTIONS.flatMap((s) => s.fields.map(([k]) => k));

const inputCls =
  'mt-1.5 w-full rounded-xl border border-[#E7DAC0] bg-white px-4 py-2.5 text-sm text-[#2B2B2B] outline-none transition placeholder:text-[#B5AEA3] focus:border-[#3F8F5B] focus:ring-2 focus:ring-[#3F8F5B]/25';

function ImageField({ label, value, onChange, hint, aspect }) {
  const pick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    if (file.size > 3 * 1024 * 1024) { toast.error('Image too large (max 3 MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div>
      <p className="text-sm font-medium text-[#2B2B2B]">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-[#9C968C]">Recommended: {hint}</p>}
      <div className="mt-2 flex items-start gap-4">
        {/* With `aspect`, the preview uses the same rounded gold frame + crop as the homepage */}
        <div
          className={aspect
            ? `shrink-0 overflow-hidden rounded-2xl bg-[#FBF6EC] ring-2 ring-[#E7AE45]/80 ${aspect === '16/9' || aspect === '4/3' ? 'w-40' : 'w-24'}`
            : 'h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E7DAC0] bg-[#FBF6EC]'}
          style={aspect ? { aspectRatio: aspect } : undefined}
        >
          {value ? <img src={value} alt="" className="h-full w-full object-cover" />
            : <span className="flex h-full w-full items-center justify-center text-[#C9C2B6]"><ImageIcon size={22} /></span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0F4A2A]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F4A2A] transition hover:bg-[#F3E9D6]">
              <Upload size={13} /> Upload
              <input type="file" accept="image/*" hidden onChange={pick} />
            </label>
            {value && (
              <button type="button" onClick={() => onChange('')}
                className="rounded-lg border border-[#E7DAC0] bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50">
                Remove
              </button>
            )}
          </div>
          <input className={`${inputCls} !py-2 text-xs`} placeholder="…or paste an image URL"
            value={value?.startsWith('data:') ? '' : (value || '')}
            onChange={(e) => onChange(e.target.value)} />
        </div>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);   // last saved snapshot, to detect unsaved edits
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState(SECTIONS[0].id);

  useEffect(() => {
    api.get('/api/admin/settings')
      .then((r) => { setForm(r.data.data || {}); setSaved(r.data.data || {}); })
      .catch(() => { setForm({}); setSaved({}); });
  }, []);

  const dirty = useMemo(
    () => !!form && !!saved && FIELD_KEYS.some((k) => (form[k] ?? '') !== (saved[k] ?? '')),
    [form, saved],
  );

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const save = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/admin/settings', form);
      setForm(data.data);
      setSaved(data.data);
      toast.success('Settings saved — changes are live on the store.');
      notifyRealtimeUpdate('store-settings-updated');
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  if (!form) return <Spinner />;

  const section = SECTIONS.find((s) => s.id === active) || SECTIONS[0];
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const sectionDirty = (s) => s.fields.some(([k]) => (form[k] ?? '') !== (saved?.[k] ?? ''));

  return (
    <form onSubmit={save} className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#0F4A2A] sm:text-3xl">Store Settings</h1>
        <p className="mt-1 text-sm text-[#9C968C]">Manage your brand, contact details, homepage and payments.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Section menu */}
        <nav className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:flex-col lg:self-start lg:overflow-visible lg:pb-0">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const on = s.id === active;
            return (
              <button type="button" key={s.id} onClick={() => setActive(s.id)}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-medium transition ${
                  on ? 'bg-white text-[#0F4A2A] shadow-sm ring-1 ring-[#E7DAC0]' : 'text-[#2B2B2B] hover:bg-white/70'
                }`}>
                <Icon size={17} className={on ? 'text-[#3F8F5B]' : 'text-[#9C968C]'} />
                <span className="whitespace-nowrap">{s.title}</span>
                {sectionDirty(s) && <span className="ml-auto h-2 w-2 rounded-full bg-[#E7AE45]" title="Unsaved changes" />}
              </button>
            );
          })}
        </nav>

        {/* Active section */}
        <section className="rounded-2xl border border-[#E7DAC0] bg-white p-6 shadow-[0_8px_24px_-18px_rgba(15,74,42,.35)] sm:p-8">
          <div className="mb-6 flex items-start gap-3 border-b border-[#E7DAC0] pb-5">
            <span className="rounded-xl bg-[#3F8F5B]/15 p-2.5 text-[#0F4A2A]"><section.icon size={20} /></span>
            <div>
              <h2 className="text-lg font-semibold text-[#0F4A2A]">{section.title}</h2>
              <p className="mt-0.5 text-sm text-[#9C968C]">{section.desc}</p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {section.fields.map(([key, label, ph, type, aspect]) => {
              const wide = type === 'image' || type === 'textarea' || key === 'store_announcement';
              return (
                <div key={key} className={wide ? 'sm:col-span-2' : ''}>
                  {type === 'image' ? (
                    <ImageField label={label} hint={ph} aspect={aspect} value={form[key] ?? ''} onChange={(v) => set(key, v)} />
                  ) : (
                    <label className="block">
                      <span className="text-sm font-medium text-[#2B2B2B]">{label}</span>
                      {type === 'textarea' ? (
                        <textarea rows={3} className={inputCls} placeholder={ph}
                          value={form[key] ?? ''} onChange={(e) => set(key, e.target.value)} />
                      ) : (
                        <input type={type === 'email' ? 'email' : type === 'number' ? 'number' : 'text'}
                          min={type === 'number' ? '0' : undefined} className={inputCls} placeholder={ph}
                          value={form[key] ?? ''} onChange={(e) => set(key, e.target.value)} />
                      )}
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-[#E7DAC0] bg-white/95 backdrop-blur lg:-mx-8">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <p className={`flex items-center gap-2 text-sm ${dirty ? 'font-medium text-[#8a6420]' : 'text-[#9C968C]'}`}>
            {dirty
              ? <><span className="h-2 w-2 rounded-full bg-[#E7AE45]" /> You have unsaved changes</>
              : <><Check size={16} className="text-[#3F8F5B]" /> All changes saved</>}
          </p>
          <div className="flex items-center gap-2">
            {dirty && (
              <button type="button" onClick={() => setForm(saved)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7DAC0] bg-white px-4 py-2 text-sm font-medium text-[#2B2B2B] transition hover:bg-[#F3E9D6]">
                <RotateCcw size={14} /> Discard
              </button>
            )}
            <button type="submit" disabled={saving || !dirty}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F4A2A] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#24392d] disabled:cursor-not-allowed disabled:opacity-50">
              <Save size={15} /> {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
