import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, Download, Upload, FileSpreadsheet, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { inr } from '../utils/format';
import { exportCsv, parseCsv } from '../utils/csv';
import { Spinner, Checkbox } from '../components/ui';

import { notifyRealtimeUpdate } from '../utils/realtime';

export default function AdminProducts() {
  const [products, setProducts] = useState(null);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(() => api.get('/api/admin/products', { params: { _t: Date.now() } })
    .then((r) => { setProducts(Array.isArray(r.data.data) ? r.data.data : []); setSelected([]); })
    .catch(() => setProducts([])), []);

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    window.addEventListener('products-updated', load);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('mahesh_organics_realtime');
        bc.onmessage = (e) => { if (e.data === 'products-updated') load(); };
      } catch (_) { }
    }
    const interval = window.setInterval(load, 5000);
    return () => {
      window.removeEventListener('focus', load);
      window.removeEventListener('products-updated', load);
      if (bc) bc.close();
      window.clearInterval(interval);
    };
  }, [load]);

  // ---- CSV bulk upload ----
  // Columns match the Add Product form. pack_sizes = "size:price:stock" joined by "|"
  // (leave blank for a single-price product). images = URLs joined by "|" (first = main image).
  // barcode blank = auto-generated. featured / trending / active = yes or no.
  const TEMPLATE_COLUMNS = [
    'name', 'category', 'brand', 'description', 'price', 'mrp', 'stock', 'low_stock_alert',
    'pack_sizes', 'images', 'barcode', 'featured', 'trending', 'active',
  ];
  const downloadTemplate = () =>
    exportCsv('products-template', [
      {
        name: 'Wood Pressed Groundnut Oil', category: 'Groundnut Oil', brand: 'Mahesh Organics',
        description: 'Pure wood-pressed groundnut oil from Thoothukudi. No chemicals, no preservatives.',
        price: '180', mrp: '210', stock: '50', low_stock_alert: '5',
        pack_sizes: '500 ml:180:30 | 1 L:340:25 | 5 L:1650:10',
        images: 'https://example.com/groundnut-oil-1.jpg | https://example.com/groundnut-oil-2.jpg',
        barcode: '', featured: 'yes', trending: 'no', active: 'yes',
      },
      {
        name: 'Wood Pressed Gingelly Oil', category: 'Gingelly Oil', brand: 'Mahesh Organics',
        description: 'Cold-pressed sesame (gingelly) oil, low-heat pressed and packed fresh.',
        price: '220', mrp: '250', stock: '40', low_stock_alert: '5',
        pack_sizes: '500 ml:220:20 | 1 L:420:20',
        images: 'https://example.com/gingelly-oil.jpg',
        barcode: '', featured: 'no', trending: 'yes', active: 'yes',
      },
      {
        name: 'Virgin Coconut Oil 200 ml', category: 'Coconut Oil', brand: 'Mahesh Organics',
        description: 'Single-size product example: leave pack_sizes blank.',
        price: '150', mrp: '175', stock: '40', low_stock_alert: '5',
        pack_sizes: '', images: 'https://example.com/coconut-oil.jpg',
        barcode: '', featured: 'no', trending: 'no', active: 'yes',
      },
    ], TEMPLATE_COLUMNS);

  const onFilePicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (!rows.length) { toast.error('CSV is empty or has no data rows'); return; }
      const { data } = await api.post('/api/admin/products/import', { rows });
      const { created, failed, errors, new_categories } = data.data;
      if (created) toast.success(`${created} product(s) imported`);
      if (new_categories?.length) toast(`New categor${new_categories.length > 1 ? 'ies' : 'y'} created: ${new_categories.join(', ')}`, { icon: '🏷️' });
      if (failed) toast.error(`${failed} row(s) skipped${errors?.[0] ? ` — e.g. ${errors[0]}` : ''}`);
      if (!created && !failed) toast('Nothing to import');
      if (created) notifyRealtimeUpdate('products-updated');
      load();
    } catch (err) {
      toast.error(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api.delete(`/api/admin/products/${id}`);
    toast.success('Product deleted');
    notifyRealtimeUpdate('products-updated');
    load();
  };

  const bulk = async (action) => {
    if (action === 'delete' && !confirm(`Delete ${selected.length} product(s)?`)) return;
    try {
      const { data } = await api.post('/api/admin/products/bulk', { ids: selected, action });
      toast.success(`${data.data.affected} product(s) updated`);
      notifyRealtimeUpdate('products-updated');
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (!products) return <Spinner />;
  const filtered = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  const allSelected = filtered.length > 0 && filtered.every((p) => selected.includes(p.id));
  const toggleAll = () => setSelected(allSelected ? [] : filtered.map((p) => p.id));
  const toggleOne = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const doExport = () =>
    exportCsv('products', products.map((p) => ({
      id: p.id, name: p.name, brand: p.brand, category: p.category,
      price: p.price, mrp: p.mrp, stock: p.stock, sold: p.sold_count, active: p.is_active ? 'yes' : 'no',
    })));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Products</h1>
            <p className="text-sm text-gray-500">{products.length} product{products.length === 1 ? '' : 's'}</p>
          </div>
          {/* Primary action — always visible next to the title on mobile */}
          <Link to="/admin/products/new" className="btn-gold !px-4 !py-2 text-sm lg:hidden"><Plus size={16} /> Add</Link>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFilePicked} className="hidden" />
          <button onClick={downloadTemplate} className="btn-outline !px-3 !py-2 justify-center text-sm" title="Download a sample CSV to fill in">
            <FileSpreadsheet size={16} /> Template
          </button>
          <button onClick={() => fileRef.current?.click()} disabled={importing} className="btn-outline !px-3 !py-2 justify-center text-sm disabled:opacity-50">
            <Upload size={16} /> {importing ? 'Importing…' : 'Bulk Upload'}
          </button>
          <button onClick={doExport} className="btn-outline !px-3 !py-2 justify-center text-sm"><Download size={16} /> Export</button>
          <Link to="/admin/products/new" className="btn-gold hidden !py-2 text-sm lg:inline-flex"><Plus size={16} /> Add Product</Link>
        </div>
      </div>

      <div className="relative w-full sm:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input className="input !py-2 pl-9 text-sm" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {/* Bulk action bar */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-gold/10 p-3 text-sm">
          <span className="font-medium">{selected.length} selected</span>
          <button onClick={() => bulk('activate')} className="flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gold/15"><Eye size={14} /> Activate</button>
          <button onClick={() => bulk('deactivate')} className="flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gold/15"><EyeOff size={14} /> Hide</button>
          <button onClick={() => bulk('delete')} className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-rose-500 hover:bg-rose-500/10"><Trash2 size={14} /> Delete</button>
          <button onClick={() => setSelected([])} className="ml-auto text-gray-400 hover:text-gold">Clear</button>
        </div>
      )}

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <p className="font-semibold">{products.length ? 'No products match your search' : 'No products yet'}</p>
          <p className="max-w-xs text-sm text-gray-500">
            {products.length ? 'Try a different name.' : 'Add your first oil, or bulk-upload a CSV using the template.'}
          </p>
          {!products.length && <Link to="/admin/products/new" className="btn-gold !py-2 text-sm"><Plus size={16} /> Add Product</Link>}
        </div>
      )}

      {/* Mobile: card list */}
      {filtered.length > 0 && (
        <div className="space-y-3 md:hidden">
          <label className="flex items-center gap-3 px-1 text-sm text-gray-500">
            <Checkbox checked={allSelected} onChange={toggleAll} /> Select all
          </label>
          {filtered.map((p) => (
            <div key={p.id} className={`card flex gap-3 p-3 ${selected.includes(p.id) ? 'ring-2 ring-[#0F4A2A]/30' : ''}`}>
              <div className="pt-1"><Checkbox checked={selected.includes(p.id)} onChange={() => toggleOne(p.id)} /></div>
              <img src={p.image} className="h-20 w-16 shrink-0 rounded-lg bg-black/5 object-cover" alt="" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 font-medium leading-snug">{p.name}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${p.is_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-gray-500/15 text-gray-500'}`}>
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-500">{p.category}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-semibold">{inr(p.price)}</span>
                    <span className={`ml-2 text-xs ${p.stock <= 5 ? 'text-rose-500' : 'text-gray-500'}`}>Stock {p.stock}</span>
                  </div>
                  <div className="flex shrink-0">
                    <Link to={`/admin/products/${p.id}/edit`} title="Edit" className="rounded-lg p-2 hover:bg-gold/10"><Pencil size={16} /></Link>
                    <button onClick={() => remove(p.id)} title="Delete" className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tablet / desktop: table */}
      <div className={`card hidden overflow-x-auto ${filtered.length ? 'md:block' : ''}`}>
        <table className="w-full min-w-[700px] text-sm">
          <thead className="text-left text-gray-400">
            <tr className="border-b border-black/5 dark:border-white/10">
              <th className="p-4"><Checkbox checked={allSelected} onChange={toggleAll} /></th>
              <th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className={`border-b border-black/5 last:border-0 dark:border-white/10 ${selected.includes(p.id) ? 'bg-gold/5' : ''}`}>
                <td className="p-4"><Checkbox checked={selected.includes(p.id)} onChange={() => toggleOne(p.id)} /></td>
                <td>
                  <div className="flex items-center gap-3">
                    <img src={p.image} className="h-12 w-10 rounded-lg object-cover" alt="" />
                    <div><p className="font-medium">{p.name}</p><p className="text-xs text-gray-400">{p.brand}</p></div>
                  </div>
                </td>
                <td>{p.category}</td>
                <td className="font-semibold">{inr(p.price)}</td>
                <td><span className={p.stock <= 5 ? 'text-rose-500' : ''}>{p.stock}</span></td>
                <td>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${p.is_active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-gray-500/15 text-gray-400'}`}>
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td>
                  <div className="flex gap-1">
                    <Link to={`/admin/products/${p.id}/edit`} className="rounded-lg p-2 hover:bg-gold/10"><Pencil size={16} /></Link>
                    <button onClick={() => remove(p.id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
