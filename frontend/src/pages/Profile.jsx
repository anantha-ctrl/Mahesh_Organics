import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { User, Lock, MapPin, Plus, Trash2, Star, ArrowLeft, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';

const TABS = [['profile', 'Profile', User], ['password', 'Password', Lock], ['addresses', 'Addresses', MapPin]];
const TAB_KEYS = TABS.map(([k]) => k);
const emptyAddr = { full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' };

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const initial = TAB_KEYS.includes(params.get('tab')) ? params.get('tab') : 'profile';
  const [tab, setTab] = useState(initial);

  // Keep the active tab in the URL so it can be deep-linked (e.g. /profile?tab=addresses).
  const selectTab = (key) => { setTab(key); setParams(key === 'profile' ? {} : { tab: key }, { replace: true }); };

  // Sync when the URL changes while already on this page (e.g. menu → Rewards).
  useEffect(() => {
    const t = params.get('tab');
    if (TAB_KEYS.includes(t) && t !== tab) setTab(t);
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gold transition">
          <ArrowLeft size={16} /> Back
        </button>
        {user?.role === 'admin' && (
          <Link to="/admin" className="text-sm font-medium text-gold hover:text-gold-light transition">
            Go to Admin Dashboard →
          </Link>
        )}
      </div>

      <h1 className="mb-8 font-display text-3xl font-bold">My Account</h1>

      {/* Mobile: horizontal scrollable tab bar (the desktop sidebar is hidden) */}
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:hidden">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} onClick={() => selectTab(key)}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${tab === key ? 'bg-gold text-ink' : 'border border-black/10 dark:border-white/10'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="flex gap-6">
        <aside className="hidden w-48 shrink-0 sm:block">
          {TABS.map(([key, label, Icon]) => (
            <button key={key} onClick={() => selectTab(key)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${tab === key ? 'bg-gold/10 text-gold' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </aside>
        <div className="min-w-0 flex-1">
          {tab === 'profile' && <ProfileTab user={user} updateUser={updateUser} />}

          {tab === 'password' && <PasswordTab />}
          {tab === 'addresses' && <AddressTab />}
        </div>
      </div>
    </div>
  );
}

/** Reads an image file, centre-crops it square and resizes to 256px JPEG. */
const resizeAvatar = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Could not read the image'));
  reader.onload = () => {
    const img = new Image();
    img.onerror = () => reject(new Error('That file is not a valid image'));
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

function AvatarPicker({ user, updateUser }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const send = async (avatar) => {
    setBusy(true);
    try {
      const { data } = await api.put('/api/profile/avatar', { avatar });
      updateUser({ avatar_url: data.data.avatar_url });
      toast.success(avatar ? 'Profile photo updated' : 'Profile photo removed');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { toast.error('Please choose a PNG, JPG or WEBP image'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5 MB'); return; }
    try { send(await resizeAvatar(file)); } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        {user.avatar_url ? (
          <img src={user.avatar_url} alt={user.name} className="h-20 w-20 rounded-full object-cover ring-2 ring-gold/40" />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-dark text-2xl font-bold text-ink">
            {user.name?.[0]?.toUpperCase()}
          </div>
        )}
        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Change photo"
          className="absolute -bottom-1 -right-1 rounded-full bg-[#0F4A2A] p-2 text-white shadow transition hover:scale-105 disabled:opacity-60">
          <Camera size={14} />
        </button>
      </div>
      <div className="text-sm">
        <p className="font-medium">Profile photo</p>
        <p className="text-xs text-gray-400">PNG, JPG or WEBP, up to 5 MB</p>
        <div className="mt-2 flex gap-3">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="text-gold hover:underline disabled:opacity-60">
            {busy ? 'Saving…' : user.avatar_url ? 'Change' : 'Upload'}
          </button>
          {user.avatar_url && (
            <button type="button" onClick={() => send(null)} disabled={busy} className="text-rose-500 hover:underline disabled:opacity-60">Remove</button>
          )}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />
    </div>
  );
}

function ProfileTab({ user, updateUser }) {
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const save = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/api/profile', form);
      updateUser({ name: data.data.name, phone: data.data.phone });
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message); }
  };
  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold">Edit Profile</h2>
      <AvatarPicker user={user} updateUser={updateUser} />
      <div><label className="text-sm text-gray-400">Name</label>
        <input className="input mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div><label className="text-sm text-gray-400">Email</label>
        <input className="input mt-1 opacity-60" value={user.email} disabled /></div>
      <div><label className="text-sm text-gray-400">Phone</label>
        <input className="input mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
      <button className="btn-gold">Save Changes</button>
    </form>
  );
}



function PasswordTab() {
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' });
  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put('/api/profile/password', form);
      toast.success('Password changed');
      setForm({ current_password: '', password: '', password_confirmation: '' });
    } catch (err) { toast.error(err.message); }
  };
  return (
    <form onSubmit={save} className="card space-y-4 p-6">
      <h2 className="text-lg font-semibold">Change Password</h2>
      <PasswordInput placeholder="Current password" value={form.current_password}
        onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
      <PasswordInput placeholder="New password" value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })} />
      <PasswordInput placeholder="Confirm new password" value={form.password_confirmation}
        onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
      <button className="btn-gold">Update Password</button>
    </form>
  );
}

function AddressTab() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(emptyAddr);
  const [show, setShow] = useState(false);

  const load = () => api.get('/api/addresses').then((r) => setAddresses(r.data.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try { await api.post('/api/addresses', form); toast.success('Address added'); setForm(emptyAddr); setShow(false); load(); }
    catch (err) { toast.error(err.message); }
  };
  const del = async (id) => { await api.delete(`/api/addresses/${id}`); toast.success('Removed'); load(); };
  const makeDefault = async (a) => { await api.put(`/api/addresses/${a.id}`, { ...a, is_default: 1 }); load(); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Saved Addresses</h2>
        <button onClick={() => setShow((s) => !s)} className="flex items-center gap-1 text-sm text-gold"><Plus size={16} /> Add</button>
      </div>
      {addresses.map((a) => (
        <div key={a.id} className="card flex items-start justify-between p-5">
          <div className="text-sm">
            <p className="font-semibold">{a.full_name} {a.is_default ? <span className="ml-2 rounded bg-gold/15 px-2 py-0.5 text-xs text-gold">Default</span> : null}</p>
            <p className="text-gray-400">{a.line1}, {a.city}, {a.state} - {a.pincode}</p>
            <p className="text-gray-400">{a.phone}</p>
          </div>
          <div className="flex gap-2">
            {!a.is_default && <button onClick={() => makeDefault(a)} title="Set default" className="text-gray-400 hover:text-gold"><Star size={18} /></button>}
            <button onClick={() => del(a.id)} className="text-gray-400 hover:text-rose-500"><Trash2 size={18} /></button>
          </div>
        </div>
      ))}
      {show && (
        <form onSubmit={save} className="card grid gap-3 p-6 sm:grid-cols-2">
          <input required className="input" placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input required className="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input required className="input sm:col-span-2" placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
          <input required className="input" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input required className="input" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <input required className="input" placeholder="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          <button className="btn-gold sm:col-span-2">Save Address</button>
        </form>
      )}
    </div>
  );
}
