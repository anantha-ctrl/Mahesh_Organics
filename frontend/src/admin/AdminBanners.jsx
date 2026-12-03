import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Image as ImageIcon, ImagePlus, X, Eye, EyeOff, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner, Checkbox } from '../components/ui';
import { notifyRealtimeUpdate } from '../utils/realtime';
import { PageHeader, Badge, EmptyState, Modal, Field, IconBtn } from './kit';

const blank = { id: null, title: '', subtitle: '', cta_label: '', cta_link: '', image_url: '', sort_order: 0, is_active: 1 };

export default function AdminBanners() {
  const [banners, setBanners] = useState(null);
  const [form, setForm] = useState(blank);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/api/admin/banners').then((r) => setBanners(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setBanners([]));
  useEffect(() => { load(); }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set('image_url', reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.image_url) { toast.error('Please add a banner image'); return; }
    setSaving(true);
    try {
      if (form.id) {
        await api.put(`/api/admin/banners/${form.id}`, form).catch(async (err) => {
          if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/banners/${form.id}/update`, form);
          throw err;
        });
      } else {
        await api.post('/api/admin/banners', form);
      }
      toast.success('Banner saved');
      setForm(blank); setShow(false); load();
      notifyRealtimeUpdate('banners-updated');
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Delete banner?')) return;
    try {
      await api.delete(`/api/admin/banners/${id}`).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/banners/${id}/delete`);
        throw err;
      });
      toast.success('Deleted');
      load();
      notifyRealtimeUpdate('banners-updated');
    } catch (err) { toast.error(err.message); }
  };

  if (!banners) return <Spinner />;
  const active = banners.filter((b) => Number(b.is_active)).length;
  const openNew = () => { setForm(blank); setShow(true); };
  const urlValue = typeof form.image_url === 'string' && !form.image_url.startsWith('data:') ? form.image_url : '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homepage banners"
        subtitle={`Slides in the storefront hero · ${active} active of ${banners.length}`}
        actions={<button onClick={openNew} className="btn-gold !py-2 text-sm"><Plus size={16} /> Add banner</button>}
      />

      {banners.length === 0 ? (
        <EmptyState icon={ImageIcon} title="No banners yet" subtitle="Add a banner to show it in the homepage slider."
          action={<button onClick={openNew} className="btn-gold !py-2 text-sm"><Plus size={16} /> Add banner</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...banners].sort((a, b) => Number(a.sort_order) - Number(b.sort_order)).map((b) => (
            <div key={b.id} className={`card overflow-hidden ${Number(b.is_active) ? '' : 'opacity-70'}`}>
              <div className="relative aspect-[16/9] bg-black/5">
                {b.image_url && <img src={b.image_url} alt={b.title} className="h-full w-full object-cover" />}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#0F4A2A] shadow-sm">#{b.sort_order}</span>
                  {Number(b.is_active) ? <Badge tone="green">Live</Badge> : <Badge tone="gray">Hidden</Badge>}
                </div>
              </div>
              <div className="border-b border-black/5 px-3 pt-3 pb-2.5">
                <p className="line-clamp-1 font-semibold leading-snug text-[#0F4A2A]">{b.title || 'Untitled banner'}</p>
                {b.subtitle && <p className="mt-0.5 truncate text-xs text-gray-500">{b.subtitle}</p>}
              </div>
              <div className="flex items-center justify-between gap-2 p-3">
                <p className="flex min-w-0 items-center gap-1 truncate text-xs text-gray-500">
                  {b.cta_label ? <>{b.cta_label} <ArrowRight size={12} /> <span className="truncate">{b.cta_link}</span></> : 'No button'}
                </p>
                <div className="flex shrink-0">
                  <IconBtn title="Edit" onClick={() => { setForm(b); setShow(true); }}><Pencil size={15} /></IconBtn>
                  <IconBtn title="Delete" danger onClick={() => del(b.id)}><Trash2 size={15} /></IconBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {show && (
        <Modal title={form.id ? 'Edit banner' : 'New banner'} icon={ImageIcon} onClose={() => setShow(false)} size="max-w-2xl"
          footer={<>
            <button type="button" onClick={() => setShow(false)} className="btn-outline flex-1 justify-center !py-2.5">Cancel</button>
            <button form="banner-form" disabled={saving} className="btn-gold flex-1 justify-center !py-2.5 disabled:opacity-60">{saving ? 'Saving…' : form.id ? 'Update banner' : 'Create banner'}</button>
          </>}>
          <form id="banner-form" onSubmit={save} className="space-y-4">
            {/* Image + preview */}
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border-2 border-dashed border-[#0F4A2A]/25 bg-[#0F4A2A]/[0.03]">
              {form.image_url ? (
                <>
                  <img src={form.image_url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => set('image_url', '')} aria-label="Remove image"
                    className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-rose-500"><X size={14} /></button>
                </>
              ) : (
                <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 text-sm text-[#0F4A2A]">
                  <ImagePlus size={26} /><span className="font-medium">Upload banner image</span>
                  <span className="text-xs text-gray-500">Wide image, 16:9 (e.g. 1920 × 1080)</span>
                  <input type="file" accept="image/*" hidden onChange={onFile} />
                </label>
              )}
            </div>
            <Field label="…or image URL"><input className="input" placeholder="https://…" value={urlValue} onChange={(e) => set('image_url', e.target.value)} /></Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" required><input required className="input" placeholder="Pure Wood-Pressed Oils" value={form.title} onChange={(e) => set('title', e.target.value)} /></Field>
              <Field label="Subtitle"><input className="input" placeholder="Fresh batch arrived" value={form.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} /></Field>
              <Field label="Button label"><input className="input" placeholder="Shop Oils" value={form.cta_label || ''} onChange={(e) => set('cta_label', e.target.value)} /></Field>
              <Field label="Button link"><input className="input" placeholder="/shop" value={form.cta_link || ''} onChange={(e) => set('cta_link', e.target.value)} /></Field>
              <Field label="Sort order" hint="Lower numbers show first."><input type="number" className="input" value={form.sort_order} onChange={(e) => set('sort_order', e.target.value)} /></Field>
              <label className="flex cursor-pointer items-center gap-2.5 self-center pt-2 text-sm font-medium sm:pt-6">
                <Checkbox checked={!!Number(form.is_active)} onChange={(e) => set('is_active', e.target.checked ? 1 : 0)} />
                {Number(form.is_active) ? <><Eye size={15} /> Live on homepage</> : <><EyeOff size={15} /> Hidden</>}
              </label>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
