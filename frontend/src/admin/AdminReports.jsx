import { useCallback, useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts';
import { Download, RefreshCw, IndianRupee, ShoppingCart, TrendingUp, Package, UserPlus, Ticket, BarChart3 } from 'lucide-react';
import api from '../api/client';
import { inr } from '../utils/format';
import { exportCsv } from '../utils/csv';
import { Spinner } from '../components/ui';
import { PageHeader, StatGrid, StatCard, Tabs, EmptyState, DataTable } from './kit';

const fmt = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

const GREEN = '#0F4A2A';
const TOOLTIP = { background: '#ffffff', border: '1px solid rgba(0,0,0,.08)', borderRadius: 12, boxShadow: '0 10px 30px -10px rgba(0,0,0,.2)' };
const LABEL = { color: '#1F2A1F', fontWeight: 600, marginBottom: 2 };
const ITEM = { color: GREEN };
const STATUS_COLORS = { pending: '#E7AE45', processing: '#5B8DB8', packed: '#7A7FC9', shipped: '#4BA3B5', delivered: '#0F4A2A', cancelled: '#D46A6A' };
const CAT_COLORS = ['#0F4A2A', '#3F8F5B', '#E7AE45', '#B07418', '#5B8DB8', '#A3B18A'];

const PRESETS = [
  ['7d', '7 days', () => [fmt(daysAgo(6)), fmt(new Date())]],
  ['30d', '30 days', () => [fmt(daysAgo(29)), fmt(new Date())]],
  ['90d', '90 days', () => [fmt(daysAgo(89)), fmt(new Date())]],
  ['month', 'This month', () => { const d = new Date(); return [fmt(new Date(d.getFullYear(), d.getMonth(), 1)), fmt(new Date())]; }],
];

export default function AdminReports() {
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState(fmt(daysAgo(29)));
  const [to, setTo] = useState(fmt(new Date()));
  const [preset, setPreset] = useState('30d');
  const [sales, setSales] = useState(null);
  const [products, setProducts] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent) => {
    if (!silent) { setSales(null); setProducts(null); setCustomers(null); }
    setRefreshing(true);
    const qs = `?from=${from}&to=${to}`;
    try {
      const [s, p, c] = await Promise.all([
        api.get(`/api/admin/reports/sales${qs}`),
        api.get(`/api/admin/reports/products${qs}`),
        api.get(`/api/admin/reports/customers${qs}`),
      ]);
      setSales(s.data.data); setProducts(p.data.data); setCustomers(c.data.data);
    } catch { setSales((x) => x || false); setProducts((x) => x || []); setCustomers((x) => x || []); }
    finally { setRefreshing(false); }
  }, [from, to]);

  useEffect(() => { load(false); }, [load]);
  useEffect(() => { const t = setInterval(() => load(true), 60000); return () => clearInterval(t); }, [load]);

  const applyPreset = (key, fn) => { const [f, t] = fn(); setPreset(key); setFrom(f); setTo(t); };

  const exportCurrent = () => {
    if (tab === 'sales' && sales) exportCsv('sales-report', sales.daily);
    if (tab === 'products' && products) exportCsv('product-report', products);
    if (tab === 'customers' && customers) exportCsv('customer-report', customers);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Sales, best sellers and top customers for any date range."
        actions={<>
          <button onClick={() => load(false)} disabled={refreshing} className="btn-outline !px-4 !py-2 text-sm disabled:opacity-50">
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={exportCurrent} className="btn-outline !px-4 !py-2 text-sm"><Download size={15} /> Export CSV</button>
        </>} />

      {/* Date range */}
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/[0.04] p-1 lg:w-auto">
          {PRESETS.map(([k, label, fn]) => (
            <button key={k} onClick={() => applyPreset(k, fn)}
              className={`whitespace-nowrap rounded-xl px-2 py-2 text-xs font-medium transition sm:px-4 sm:text-sm ${preset === k ? 'bg-[#0F4A2A] text-white shadow-sm' : 'text-gray-600 hover:text-[#0F4A2A]'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
          <input type="date" value={from} max={to} onChange={(e) => { setFrom(e.target.value); setPreset(''); }} className="input !py-2 text-sm" />
          <span className="text-gray-400">to</span>
          <input type="date" value={to} min={from} max={fmt(new Date())} onChange={(e) => { setTo(e.target.value); setPreset(''); }} className="input !py-2 text-sm" />
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} items={[['sales', 'Sales'], ['products', 'Top products'], ['customers', 'Top customers']]} />

      {tab === 'sales' && (sales === null ? <Spinner /> : !sales ? <EmptyState icon={BarChart3} title="Could not load the report" /> : (
        <div className="space-y-6">
          <StatGrid cols={3}>
            <StatCard icon={IndianRupee} label="Revenue" value={inr(sales.online_revenue ?? sales.total_revenue)} tone="honey" />
            <StatCard icon={ShoppingCart} label="Orders" value={sales.total_orders} />
            <StatCard icon={TrendingUp} label="Avg order value" value={inr(sales.avg_order_value)} tone="emerald" />
            <StatCard icon={Package} label="Items sold" value={sales.items_sold} tone="sky" />
            <StatCard icon={UserPlus} label="New customers" value={sales.new_customers} tone="violet" />
            <StatCard icon={Ticket} label="Coupons used" value={sales.coupons_used} tone="amber" />
          </StatGrid>

          <ChartCard title="Daily revenue">
            {sales.daily.length === 0 ? <NoData /> : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={sales.daily.map((d) => ({ day: d.day.slice(5), revenue: Number(d.revenue) }))} margin={{ left: -10, right: 8 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={GREEN} stopOpacity={0.3} /><stop offset="100%" stopColor={GREEN} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,.06)" vertical={false} />
                  <XAxis dataKey="day" stroke="#9C968C" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#9C968C" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                  <Tooltip contentStyle={TOOLTIP} labelStyle={LABEL} itemStyle={ITEM} formatter={(v) => inr(v)} />
                  <Area type="monotone" dataKey="revenue" stroke={GREEN} strokeWidth={2.5} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Orders by status">
              {sales.status_breakdown.length === 0 ? <NoData /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={sales.status_breakdown.map((s) => ({ ...s, count: Number(s.count) }))} margin={{ left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,.06)" vertical={false} />
                    <XAxis dataKey="status" stroke="#9C968C" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#9C968C" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(15,74,42,.06)' }} contentStyle={TOOLTIP} labelStyle={LABEL} itemStyle={ITEM} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {sales.status_breakdown.map((s, i) => <Cell key={i} fill={STATUS_COLORS[s.status] || GREEN} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="Revenue by category">
              {sales.category_breakdown.length === 0 ? <NoData /> : (
                <div className="space-y-3">
                  {(() => {
                    const rows = sales.category_breakdown.map((c) => ({ ...c, revenue: Number(c.revenue) }));
                    const max = Math.max(...rows.map((r) => r.revenue), 1);
                    return rows.map((c, i) => (
                      <div key={c.category}>
                        <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{c.category}</span><span className="text-gray-600">{inr(c.revenue)}</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-black/5">
                          <div className="h-full rounded-full" style={{ width: `${(c.revenue / max) * 100}%`, background: CAT_COLORS[i % CAT_COLORS.length] }} />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </ChartCard>
          </div>

          <ChartCard title="Payment methods">
            {sales.payment_breakdown.length === 0 ? <NoData /> : (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {sales.payment_breakdown.map((pm) => (
                  <div key={pm.method} className="rounded-2xl border border-black/5 bg-black/[0.02] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4A2A]">{pm.method || '—'}</p>
                    <p className="mt-1 text-lg font-bold sm:text-xl">{inr(pm.revenue)}</p>
                    <p className="text-xs text-gray-500">{pm.orders} order{Number(pm.orders) === 1 ? '' : 's'}</p>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
        </div>
      ))}

      {tab === 'products' && (!products ? <Spinner /> : products.length === 0
        ? <EmptyState icon={Package} title="No sales in this range" subtitle="Try a longer date range." />
        : (
          <DataTable rows={products} rowKey={(p) => p.id ?? p.name} minWidth={600}
            columns={[
              { label: '#', className: 'w-10 text-gray-400', render: (p) => products.indexOf(p) + 1 },
              { label: 'Product', className: 'font-medium', render: (p) => p.name },
              { label: 'Units sold', render: (p) => p.units_sold },
              { label: 'Revenue', className: 'font-semibold', render: (p) => inr(p.revenue) },
              { label: 'Stock', render: (p) => <span className={Number(p.stock) <= 5 ? 'font-semibold text-rose-600' : ''}>{p.stock}</span> },
            ]}
            renderCard={(p) => (
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F4A2A]/10 text-sm font-bold text-[#0F4A2A]">{products.indexOf(p) + 1}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-gray-500">{p.units_sold} sold · stock {p.stock}</p></div>
                <span className="shrink-0 font-semibold">{inr(p.revenue)}</span>
              </div>
            )} />
        ))}

      {tab === 'customers' && (!customers ? <Spinner /> : customers.length === 0
        ? <EmptyState icon={UserPlus} title="No customer orders in this range" subtitle="Try a longer date range." />
        : (
          <DataTable rows={customers} rowKey={(c) => c.id ?? c.email} minWidth={560}
            columns={[
              { label: '#', className: 'w-10 text-gray-400', render: (c) => customers.indexOf(c) + 1 },
              { label: 'Customer', className: 'font-medium', render: (c) => c.name },
              { label: 'Email', className: 'text-gray-500', render: (c) => c.email },
              { label: 'Orders', render: (c) => c.orders },
              { label: 'Total spent', className: 'font-semibold', render: (c) => inr(c.total_spent) },
            ]}
            renderCard={(c) => (
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F4A2A]/10 text-sm font-bold text-[#0F4A2A]">{customers.indexOf(c) + 1}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{c.name}</p><p className="truncate text-xs text-gray-500">{c.orders} orders · {c.email}</p></div>
                <span className="shrink-0 font-semibold">{inr(c.total_spent)}</span>
              </div>
            )} />
        ))}
    </div>
  );
}

const ChartCard = ({ title, children }) => (
  <div className="card p-4 sm:p-6">
    <h3 className="mb-4 font-semibold">{title}</h3>
    {children}
  </div>
);
const NoData = () => <p className="py-12 text-center text-sm text-gray-500">No data in this range</p>;
