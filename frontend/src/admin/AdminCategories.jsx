import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner } from '../components/ui';
import { notifyRealtimeUpdate } from '../utils/realtime';

export default function AdminCategories() {
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState({ id: null, name: '', description: '', image_url: '', parent_id: '', is_active: 1 });
  const [show, setShow] = useState(false);

  const load = () => api.get('/api/admin/categories').then((r) => setCats(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setCats([]));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, parent_id: form.parent_id || null };
    try {
      if (form.id) {
        await api.put(`/api/admin/categories/${form.id}`, payload).catch(async (err) => {
          if (err.response?.status === 403 || !err.response) {
            return api.post(`/api/admin/categories/${form.id}/update`, payload);
          }
          throw err;
        });
      } else {
        await api.post('/api/admin/categories', payload);
      }
      toast.success('Saved');
      setShow(false); setForm({ id: null, name: '', description: '', image_url: '', parent_id: '', is_active: 1 });
      load();
      notifyRealtimeUpdate('categories-updated');
    } catch (err) { toast.error(err.message); }
  };

  // Compress and read chosen file as a base64 data-URI (max 1200px, 0.8 quality)
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setForm((f) => ({ ...f, image_url: compressed }));
      };
      img.onerror = () => toast.error('Failed to load image');
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // allow re-selecting the same file
  };

  const edit = (c) => { window.scrollTo({ top: 0, behavior: 'smooth' }); setForm({ id: c.id, name: c.name, description: c.description || '', image_url: c.image_url || '', parent_id: c.parent_id || '', is_active: c.is_active }); setShow(true); };
  const del = async (id) => {
    if (!confirm('Delete category? Products in it will be removed.')) return;
    await api.delete(`/api/admin/categories/${id}`);
    toast.success('Deleted');
    load();
    notifyRealtimeUpdate('categories-updated');
  };

  if (!cats) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Categories</h1>
        <button onClick={() => { setForm({ id: null, name: '', description: '', image_url: '', parent_id: '', is_active: 1 }); setShow(true); }} className="btn-gold !py-2 text-sm"><Plus size={16} /> Add</button>
      </div>

      {show && (
        <form onSubmit={save} className="card space-y-5 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">{form.id ? 'Edit category' : 'New category'}</h2>
            <button type="button" onClick={() => setShow(false)} aria-label="Close" className="rounded-lg p-1.5 text-gray-500 hover:bg-black/5"><X size={18} /></button>
          </div>

          <div className="grid gap-5 md:grid-cols-[160px_1fr]">
            {/* Category image — upload from device (3:4 portrait) */}
            <div>
              <span className="mb-1.5 block text-sm font-medium">Image</span>
              {form.image_url ? (
                <div className="relative mx-auto aspect-[3/4] w-32 overflow-hidden rounded-[1.25rem] ring-2 ring-[#E7AE45]/70 md:mx-0 md:w-full">
                  <img src={form.image_url} alt="Category" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setForm({ ...form, image_url: '' })} aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white hover:bg-rose-500">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="mx-auto flex aspect-[3/4] w-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0F4A2A]/30 bg-[#0F4A2A]/[0.03] p-3 text-center text-sm text-[#0F4A2A] transition hover:border-[#0F4A2A]/60 hover:bg-[#0F4A2A]/[0.06] md:mx-0 md:w-full">
                  <ImagePlus size={22} />
                  <span className="font-medium">Upload image</span>
                  <span className="text-[11px] text-gray-500">3:4 portrait</span>
                  <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                </label>
              )}
            </div>

            <div className="grid content-start gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Name <span className="text-rose-500">*</span></span>
                <input required className="input" placeholder="e.g. Groundnut Oil" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>

              {/* Parent category — "Top-level" means it has no parent. */}
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Parent category</span>
                <select className="input" value={form.parent_id}
                  onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
                  <option value="">Top-level (no parent)</option>
                  {cats.filter((c) => c.id !== form.id).map((c) => (
                    <option key={c.id} value={c.id}>Under: {c.name}</option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium">Description</span>
                <textarea rows={3} className="input resize-y" placeholder="Short description shown on the storefront" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>

              <p className="rounded-lg border border-[#E7AE45]/40 bg-[#E7AE45]/10 p-3 text-xs leading-relaxed text-gray-600 sm:col-span-2">
                <span className="font-semibold text-[#0F4A2A]">Image tip:</span> use a <strong>3:4 portrait</strong> image
                (e.g. <strong>600 × 800 px</strong> or <strong>900 × 1200 px</strong>) for the best look on the storefront.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-black/5 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShow(false)} className="btn-outline justify-center">Cancel</button>
            <button className="btn-gold justify-center">{form.id ? 'Update category' : 'Create category'}</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <div key={c.id} className="card flex items-center justify-between p-4 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {c.image_url ? (
                <img src={c.image_url} alt={c.name} className="h-12 w-9 rounded-lg object-cover border border-black/10 dark:border-white/10 shrink-0 aspect-[3/4]" />
              ) : (
                <div className="h-12 w-9 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center text-gray-400 shrink-0 text-[10px] font-bold">No img</div>
              )}
              <div className="min-w-0">
                <p className="font-semibold truncate">{c.name}</p>
                <p className="text-xs text-gray-400">
                  {c.product_count} products{c.parent_name ? ` · under ${c.parent_name}` : ''}
                </p>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => edit(c)} className="rounded-lg p-2 hover:bg-gold/10"><Pencil size={16} /></button>
              <button onClick={() => del(c.id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
