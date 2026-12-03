import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Save, AlertTriangle, PackageCheck, PackageX, Boxes, Minus, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner } from '../components/ui';

/*
 * Inventory — stock at a glance + quick edits.
 * Stat cards double as filters; each product row can edit its own stock,
 * its low-stock threshold and the stock of every pack size.
 */
const FILTERS = {
  all: { label: 'All products', icon: Boxes, tone: 'text-[#0F4A2A] bg-[#0F4A2A]/10', ring: 'ring-[#0F4A2A]' },
  in: { label: 'In stock', icon: PackageCheck, tone: 'text-emerald-600 bg-emerald-500/10', ring: 'ring-emerald-500' },
  low: { label: 'Low stock', icon: AlertTriangle, tone: 'text-amber-600 bg-amber-500/10', ring: 'ring-amber-500' },
  out: { label: 'Out of stock', icon: PackageX, tone: 'text-rose-600 bg-rose-500/10', ring: 'ring-rose-500' },
};

const statusOf = (p) => (p.stock === 0 ? 'out' : p.stock <= p.low_stock_alert ? 'low' : 'in');

export default function AdminInventory() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [edits, setEdits] = useState({}); // id -> { stock, low_stock_alert, variants: { vid: stock } }
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/api/admin/inventory')
    .then((r) => { setItems(Array.isArray(r.data.data) ? r.data.data : []); setEdits({}); })
    .catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  if (!items) return <Spinner />;

  const counts = { all: items.length, in: 0, low: 0, out: 0 };
  items.forEach((p) => { counts[statusOf(p)] += 1; });

  const filtered = items
    .filter((p) => filter === 'all' || statusOf(p) === filter)
    .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  // ---- editing helpers ----
  const clamp = (v) => (v === '' ? '' : Math.max(0, parseInt(v, 10) || 0));
  const valOf = (p, key) => (edits[p.id]?.[key] ?? p[key]);
  const vValOf = (p, v) => (edits[p.id]?.variants?.[v.id] ?? v.stock);
  const setEdit = (id, key, value) => setEdits((e) => ({ ...e, [id]: { ...e[id], [key]: clamp(value) } }));
  const setVEdit = (id, vid, value) =>
    setEdits((e) => ({ ...e, [id]: { ...e[id], variants: { ...(e[id]?.variants || {}), [vid]: clamp(value) } } }));

  const dirty = (p) => {
    const e = edits[p.id];
    if (!e) return false;
    if (Number(valOf(p, 'stock')) !== p.stock || Number(valOf(p, 'low_stock_alert')) !== p.low_stock_alert) return true;
    return (p.variants || []).some((v) => Number(vValOf(p, v)) !== v.stock);
  };
  const dirtyItems = items.filter(dirty);

  const payloadFor = (p) => ({
    stock: Number(valOf(p, 'stock')) || 0,
    low_stock_alert: Number(valOf(p, 'low_stock_alert')) || 0,
    variants: (p.variants || []).map((v) => ({ id: v.id, stock: Number(vValOf(p, v)) || 0 })),
  });

  const save = async (p) => {
    try {
      await api.put(`/api/admin/inventory/${p.id}`, payloadFor(p));
      toast.success(`${p.name} updated`);
      load();
    } catch (e) { toast.error(e.message); }
  };

  const saveAll = async () => {
    setBusy(true);
    try {
      await Promise.all(dirtyItems.map((p) => api.put(`/api/admin/inventory/${p.id}`, payloadFor(p))));
      toast.success(`${dirtyItems.length} product(s) updated`);
      load();
    } catch (e) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Inventory</h1>
          <p className="text-sm text-gray-500">Track stock levels and update quantities for every pack size.</p>
        </div>
        <button onClick={load} className="btn-outline !px-4 !py-2 text-sm"><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* Stat cards = filters */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Object.entries(FILTERS).map(([key, f]) => {
          const Icon = f.icon;
          const active = filter === key;
          return (
            <button key={key} onClick={() => setFilter(key)}
              className={`card flex items-center gap-3 p-4 text-left transition sm:gap-4 sm:p-5 ${active ? `ring-2 ${f.ring}` : 'hover:-translate-y-0.5'}`}>
              <span className={`rounded-xl p-2.5 sm:p-3 ${f.tone}`}><Icon size={20} /></span>
              <span className="min-w-0">
                <span className="block truncate text-xs text-gray-500 sm:text-sm">{f.label}</span>
                <span className="block text-2xl font-bold">{counts[key]}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input className="input !py-2 pl-9 text-sm" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filter !== 'all' && (
          <button onClick={() => setFilter('all')} className="self-start text-sm font-medium text-[#0F4A2A] underline-offset-4 hover:underline sm:self-auto">
            Showing {FILTERS[filter].label.toLowerCase()} · Clear filter
          </button>
        )}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="rounded-2xl bg-[#0F4A2A]/10 p-4 text-[#0F4A2A]"><Boxes size={26} /></span>
          <p className="font-semibold">{items.length ? 'No products match' : 'No products yet'}</p>
          <p className="max-w-xs text-sm text-gray-500">
            {items.length ? 'Try a different search or clear the filter.' : 'Add products to start tracking their stock here.'}
          </p>
          {!items.length && <Link to="/admin/products/new" className="btn-gold !py-2 text-sm"><Plus size={16} /> Add Product</Link>}
        </div>
      ) : (
        <div className="card divide-y divide-black/5 overflow-hidden">
          {/* Column labels (desktop) */}
          <div className="hidden grid-cols-[minmax(0,2.2fr)_1fr_110px_150px_120px_96px] items-center gap-4 bg-black/[0.02] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 lg:grid">
            <span>Product</span><span>Status</span><span>Sold</span><span>Stock</span><span>Alert at</span><span />
          </div>

          {filtered.map((p) => {
            const st = statusOf(p);
            const isDirty = dirty(p);
            return (
              <div key={p.id} className={`px-4 py-4 sm:px-5 ${isDirty ? 'bg-[#E7AE45]/10' : ''}`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 lg:grid-cols-[minmax(0,2.2fr)_1fr_110px_150px_120px_96px]">
                  {/* Product */}
                  <div className="flex min-w-0 items-center gap-3">
                    {p.image
                      ? <img src={p.image} className="h-14 w-12 shrink-0 rounded-lg border border-black/5 object-cover" alt="" />
                      : <span className="flex h-14 w-12 shrink-0 items-center justify-center rounded-lg bg-black/5 text-gray-400"><Boxes size={18} /></span>}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-gray-500">{p.category}{p.is_active ? '' : ' · Hidden'}</p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="justify-self-end lg:justify-self-start"><Badge status={st} /></div>

                  {/* Sold */}
                  <div className="hidden text-sm text-gray-600 lg:block">{p.sold_count} sold</div>

                  {/* Stock + alert (mobile: own row) */}
                  <div className="col-span-2 grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-[150px_120px] lg:gap-4">
                    <label className="block">
                      <span className="mb-1 block text-xs text-gray-500 lg:hidden">Stock</span>
                      <Stepper value={valOf(p, 'stock')} onChange={(v) => setEdit(p.id, 'stock', v)} tone={st} />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs text-gray-500 lg:hidden">Alert at</span>
                      <input type="number" min="0" value={valOf(p, 'low_stock_alert')} onChange={(e) => setEdit(p.id, 'low_stock_alert', e.target.value)}
                        className="input !h-10 !py-0 text-center text-sm" />
                    </label>
                  </div>

                  {/* Save / reset */}
                  <div className="col-span-2 flex justify-end gap-2 lg:col-span-1">
                    {isDirty && (
                      <>
                        <button onClick={() => setEdits((e) => { const n = { ...e }; delete n[p.id]; return n; })} title="Undo changes"
                          className="rounded-full p-2 text-gray-500 hover:bg-black/5"><RotateCcw size={15} /></button>
                        <button onClick={() => save(p)} className="btn-gold !px-3 !py-1.5 text-xs"><Save size={14} /> Save</button>
                      </>
                    )}
                  </div>
                </div>

                {/* Pack sizes */}
                {p.variants?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 lg:pl-[60px]">
                    {p.variants.map((v) => {
                      const val = vValOf(p, v);
                      const n = Number(val) || 0;
                      return (
                        <label key={v.id} className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${n === 0 ? 'border-rose-200 bg-rose-50' : n <= p.low_stock_alert ? 'border-amber-200 bg-amber-50' : 'border-black/10 bg-white'}`}>
                          <span className="font-semibold text-[#0F4A2A]">{v.size || 'Pack'}</span>
                          <input type="number" min="0" value={val} onChange={(e) => setVEdit(p.id, v.id, e.target.value)}
                            className="w-14 rounded-md border border-black/10 bg-white px-1.5 py-0.5 text-center text-xs outline-none focus:border-[#0F4A2A]" />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Save-all bar */}
      {dirtyItems.length > 1 && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-[#0F4A2A] px-4 py-3 text-white shadow-2xl lg:left-[calc(16rem+1rem)]">
          <span className="text-sm">{dirtyItems.length} products changed</span>
          <div className="flex gap-2">
            <button onClick={() => setEdits({})} className="rounded-full px-3 py-1.5 text-sm text-white/80 hover:text-white">Discard</button>
            <button onClick={saveAll} disabled={busy} className="rounded-full bg-[#E7AE45] px-4 py-1.5 text-sm font-semibold text-[#0F4A2A] transition hover:bg-white disabled:opacity-60">
              {busy ? 'Saving…' : 'Save all'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ status }) {
  const map = {
    in: ['In stock', 'bg-emerald-500/15 text-emerald-700'],
    low: ['Low stock', 'bg-amber-500/15 text-amber-700'],
    out: ['Out of stock', 'bg-rose-500/15 text-rose-600'],
  };
  const [label, cls] = map[status];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />{label}
  </span>;
}

function Stepper({ value, onChange, tone }) {
  const n = Number(value) || 0;
  const color = tone === 'out' ? 'text-rose-600' : tone === 'low' ? 'text-amber-600' : 'text-[#1F2A1F]';
  return (
    <div className="flex h-10 items-center overflow-hidden rounded-xl border border-black/10 bg-white">
      <button type="button" onClick={() => onChange(Math.max(0, n - 1))} aria-label="Decrease"
        className="flex h-full w-10 items-center justify-center text-gray-500 transition hover:bg-[#0F4A2A] hover:text-white"><Minus size={14} /></button>
      <input type="number" min="0" value={value} onChange={(e) => onChange(e.target.value)}
        className={`h-full w-full min-w-0 bg-transparent text-center text-sm font-semibold outline-none ${color}`} />
      <button type="button" onClick={() => onChange(n + 1)} aria-label="Increase"
        className="flex h-full w-10 items-center justify-center text-gray-500 transition hover:bg-[#0F4A2A] hover:text-white"><Plus size={14} /></button>
    </div>
  );
}
