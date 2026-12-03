import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, X, Trash2, ImagePlus, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner, Checkbox } from '../components/ui';
import { notifyRealtimeUpdate } from '../utils/realtime';

const blank = {
  name: '', category_id: '', barcode: '', brand: '', description: '', price: '', mrp: '',
  stock: 0, low_stock_alert: 5, is_featured: 0, is_trending: 0, is_active: 1,
};

// One-tap pack sizes for oils.
const PACK_SIZES = ['100 ml', '200 ml', '250 ml', '500 ml', '1 L', '2 L', '5 L'];

export default function AdminProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(blank);
  const [images, setImages] = useState([]); // {url}
  const dragImg = useRef(null);
  // Pack sizes: { size, price (absolute ₹), stock, color, color_hex }
  const [variants, setVariants] = useState([]);
  // Specifications are no longer edited here, but any already saved are kept as-is.
  const [specs, setSpecs] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/admin/categories').then((r) => setCats(r.data.data)).catch(() => {});
    if (editing) {
      // Load product via admin list (kept simple); fetch single via public slug not available by id, so use list.
      api.get('/api/admin/products').then((r) => {
        const p = r.data.data.find((x) => String(x.id) === String(id));
        if (p) {
          setForm({
            name: p.name, category_id: '', barcode: p.barcode || '', brand: p.brand || '', description: '', price: p.price,
            mrp: p.mrp, stock: p.stock, low_stock_alert: 5,
            is_featured: p.is_featured, is_trending: p.is_trending, is_active: p.is_active,
          });
          // Pull full detail (category, specs, variants, images) from public endpoint
          api.get(`/api/products/${p.slug}`).then((d) => {
            const f = d.data.data;
            const base = Number(f.price ?? p.price) || 0;
            setForm((s) => ({ ...s, category_id: f.category_id, description: f.description || '' }));
            setImages((f.images || []).map((i) => ({ url: i.image_url })));
            // Stored as a difference from the base price → show the real pack price.
            setVariants((f.variants || []).map((v) => ({
              size: v.size || '', color: v.color || '', color_hex: v.color_hex || '', stock: v.stock,
              price: +(base + Number(v.price_diff || 0)).toFixed(2),
            })));
            if (f.specifications && Object.keys(f.specifications).length) setSpecs(Object.entries(f.specifications).map(([k, v]) => ({ k, v })));
          }).catch(() => {});
        } else {
          toast.error('Product not found');
        }
        setLoading(false);
      }).catch(() => { setLoading(false); }); // 401/expired-token etc. — interceptor handles redirect
    }
  }, [id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleImageUpload = (e) => {
    const files = [...e.target.files];
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => setImages((prev) => [...prev, { url: reader.result }]);
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const sizes = variants.map((v) => String(v.size).trim().toLowerCase());
    if (new Set(sizes).size !== sizes.length) { toast.error('Each pack size can be added only once'); return; }

    const specObj = {};
    specs.forEach((s) => { if (s.k) specObj[s.k] = s.v; });
    const base = Number(form.price) || 0;
    const payload = {
      ...form,
      specifications: specObj,
      images: images.map((i) => i.url),
      // Each pack has its own price; the API stores it as a difference from the
      // base price (cart + orders charge price + price_diff).
      variants: variants.map(({ price, ...v }) => ({
        ...v, size: String(v.size).trim(),
        price_diff: +((Number(price) || 0) - base).toFixed(2),
      })),
    };
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/admin/products/${id}`, payload).catch(async (err) => {
          if (err.response?.status === 403 || !err.response) {
            return api.post(`/api/admin/products/${id}/update`, payload);
          }
          throw err;
        });
      } else {
        await api.post('/api/admin/products', payload);
      }
      notifyRealtimeUpdate('products-updated');
      toast.success(editing ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  const basePrice = Number(form.price) || 0;
  const addVariant = (size = '') =>
    setVariants((vs) => [...vs, { size, price: form.price || '', stock: 0, color: '', color_hex: '' }]);
  const usedSizes = new Set(variants.map((v) => String(v.size).trim().toLowerCase()));
  const discount = Number(form.mrp) > basePrice && basePrice > 0
    ? Math.round(((Number(form.mrp) - basePrice) / Number(form.mrp)) * 100) : 0;

  const pillBtn = 'inline-flex w-full items-center justify-center gap-1 whitespace-nowrap sm:w-auto rounded-full border border-[#0F4A2A]/20 px-3 py-1.5 text-sm font-medium text-[#0F4A2A] transition hover:bg-[#0F4A2A] hover:text-white';

  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={() => navigate('/admin/products')} aria-label="Back to products"
          className="rounded-xl border border-black/10 p-2 text-gray-600 transition hover:bg-[#0F4A2A] hover:text-white">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold">{editing ? 'Edit product' : 'New product'}</h1>
          <p className="text-sm text-gray-500">{editing ? 'Update details, pack sizes and prices.' : 'Add an oil with its pack sizes and prices.'}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* ───────── Main column ───────── */}
        <div className="min-w-0 space-y-6">
          <Section title="Basic details">
            <Field label="Product name" required>
              <input required className="input" placeholder="e.g. Wood Pressed Groundnut Oil" value={form.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field label="Description">
              <textarea rows={4} className="input resize-y" placeholder="How it is made, taste, best uses…" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </Section>

          {/* Images */}
          <Section title="Images" hint="Drag to reorder — the first image is the main one.">
            <div className="flex flex-wrap gap-3">
              {images.map((img, i) => (
                <div key={i} draggable
                  onDragStart={() => (dragImg.current = i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    const from = dragImg.current;
                    if (from == null || from === i) return;
                    const next = [...images];
                    const [moved] = next.splice(from, 1);
                    next.splice(i, 0, moved);
                    setImages(next);
                    dragImg.current = null;
                  }}
                  className="relative h-28 w-24 cursor-grab active:cursor-grabbing">
                  <img src={img.url} className="h-full w-full rounded-xl border border-black/10 object-cover" alt="" />
                  {i === 0 && <span className="absolute inset-x-0 bottom-0 rounded-b-xl bg-[#0F4A2A] py-0.5 text-center text-[9px] font-bold tracking-wider text-white">MAIN</span>}
                  <button type="button" onClick={() => setImages(images.filter((_, x) => x !== i))} aria-label="Remove image"
                    className="absolute -right-2 -top-2 rounded-full bg-rose-500 p-1 text-white shadow"><X size={12} /></button>
                </div>
              ))}
              <label className="flex h-28 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#0F4A2A]/30 bg-[#0F4A2A]/[0.03] text-xs font-medium text-[#0F4A2A] transition hover:border-[#0F4A2A]/60">
                <ImagePlus size={20} /> Add image
                <input type="file" accept="image/*" multiple hidden onChange={handleImageUpload} />
              </label>
            </div>
            <input className="input text-sm" placeholder="…or paste an image URL and press Enter"
              onKeyDown={(e) => { if (e.key === 'Enter' && e.target.value) { e.preventDefault(); setImages([...images, { url: e.target.value }]); e.target.value = ''; } }} />
          </Section>

          {/* Pack sizes — each with its own price + stock */}
          <Section
            title="Pack sizes & prices"
            hint="Add every bottle size you sell (100 ml up to 5 L). Each size has its own selling price and stock."
            action={<button type="button" onClick={() => addVariant()} className={pillBtn}><Plus size={14} /> Add size</button>}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500">Quick add:</span>
              {PACK_SIZES.filter((s) => !usedSizes.has(s.toLowerCase())).map((s) => (
                <button key={s} type="button" onClick={() => addVariant(s)}
                  className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-gray-700 transition hover:border-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-white">
                  + {s}
                </button>
              ))}
            </div>

            {variants.length === 0 ? (
              <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-gray-500">
                No pack sizes yet — the product sells at the single price under Pricing.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-black/10">
                <div className="hidden grid-cols-[1.2fr_1fr_1fr_40px] gap-3 bg-black/[0.03] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 sm:grid">
                  <span>Pack size</span><span>Price (₹)</span><span>Stock</span><span />
                </div>
                {variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_40px] items-end gap-3 border-t border-black/5 p-3 first:border-t-0 sm:grid-cols-[1.2fr_1fr_1fr_40px] sm:items-center sm:px-4">
                    <label className="col-span-2 block sm:col-span-1">
                      <span className="mb-1 block text-xs text-gray-500 sm:hidden">Pack size</span>
                      <input required className="input !py-2 text-sm" placeholder="e.g. 500 ml" value={v.size}
                        onChange={(e) => upd(setVariants, variants, i, 'size', e.target.value)} />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs text-gray-500 sm:hidden">Price (₹)</span>
                      <input required type="number" min="0" step="0.01" className="input !py-2 text-sm" placeholder="0" value={v.price}
                        onChange={(e) => upd(setVariants, variants, i, 'price', e.target.value)} />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs text-gray-500 sm:hidden">Stock</span>
                      <input type="number" min="0" className="input !py-2 text-sm" placeholder="0" value={v.stock}
                        onChange={(e) => upd(setVariants, variants, i, 'stock', e.target.value)} />
                    </label>
                    <button type="button" onClick={() => setVariants(variants.filter((_, x) => x !== i))} aria-label="Remove size"
                      className="col-start-3 row-start-1 self-end justify-self-end rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 sm:col-start-4 sm:self-center">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

        </div>

        {/* ───────── Side column ───────── */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <Section title="Status">
            <div className="space-y-3 text-sm">
              <Toggle label="Active (visible in store)" v={form.is_active} on={(v) => set('is_active', v)} />
              <Toggle label="Featured on home page" v={form.is_featured} on={(v) => set('is_featured', v)} />
              <Toggle label="Trending" v={form.is_trending} on={(v) => set('is_trending', v)} />
            </div>
          </Section>

          <Section title="Organisation">
            <Field label="Category" required>
              <select required className="input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">Select a category…</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Brand">
              <input className="input" placeholder="Mahesh Organics" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
            </Field>
          </Section>

          <Section title="Pricing" hint={variants.length ? 'Base price = the default (smallest) pack. Each pack size uses its own price.' : undefined}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price (₹)" required>
                <input type="number" min="0" step="0.01" required className="input" value={form.price} onChange={(e) => set('price', e.target.value)} />
              </Field>
              <Field label="MRP (₹)" required>
                <input type="number" min="0" step="0.01" required className="input" value={form.mrp} onChange={(e) => set('mrp', e.target.value)} />
              </Field>
            </div>
            {discount > 0 && <p className="text-xs font-medium text-emerald-600">{discount}% off MRP</p>}
          </Section>

          <Section title="Inventory">
            <div className="grid grid-cols-2 gap-3">
              <Field label={variants.length ? 'Base stock' : 'Stock'}>
                <input type="number" min="0" className="input" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
              </Field>
              <Field label="Low-stock alert">
                <input type="number" min="0" className="input" value={form.low_stock_alert} onChange={(e) => set('low_stock_alert', e.target.value)} />
              </Field>
            </div>
            <Field label="Barcode" hint="Leave empty to auto-generate a 13-digit EAN-13.">
              <input className="input" placeholder="Auto-generated" value={form.barcode} onChange={(e) => set('barcode', e.target.value)} />
            </Field>
          </Section>

          {/* Actions */}
          <div className="flex gap-3">
            <button type="button" onClick={() => navigate('/admin/products')} className="btn-outline !px-5 justify-center whitespace-nowrap">Cancel</button>
            <button disabled={saving} className="btn-gold !px-5 flex-1 justify-center whitespace-nowrap disabled:opacity-60">
              {saving ? 'Saving…' : editing ? 'Update product' : 'Create product'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

const upd = (setter, arr, i, k, val) => setter(arr.map((x, idx) => (idx === i ? { ...x, [k]: val } : x)));

const Section = ({ title, hint, action, children }) => (
  <section className="card space-y-4 p-5 sm:p-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-semibold">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {children}
  </section>
);

const Field = ({ label, hint, required, children }) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-gray-700">
      {label}{required && <span className="text-rose-500"> *</span>}
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
  </div>
);

const Toggle = ({ label, v, on }) => (
  <label className="flex cursor-pointer items-center gap-2.5">
    <Checkbox checked={!!Number(v)} onChange={(e) => on(e.target.checked ? 1 : 0)} /> {label}
  </label>
);
