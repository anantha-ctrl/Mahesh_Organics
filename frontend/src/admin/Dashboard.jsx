import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area,
} from 'recharts';
import { motion } from 'framer-motion';
import {
  IndianRupee, ShoppingCart, Users, Package, AlertTriangle, RefreshCw,
  Clock, UserPlus, Receipt, Store, Plus, ArrowUpRight, ArrowDownRight,
  ShoppingBag, Star, Activity, CheckCircle2, CalendarDays, ChevronRight,
} from 'lucide-react';
import api from '../api/client';
import { inr, dateFmt, timeAgo, statusColor } from '../utils/format';
import { useAuth } from '../context/AuthContext';

/* ── Palette (matches the storefront theme) ───────────────────────────── */
const C = {
  forest: '#0F4A2A',   // primary dark green
  sage: '#3F8F5B',     // brand green
  terracotta: '#B07418',
  honey: '#E7AE45',
  grid: '#E7DAC0',
  axis: '#9C968C',
};

const TOOLTIP = { background: '#fff', border: '1px solid #E7DAC0', borderRadius: 12, boxShadow: '0 12px 30px -12px rgba(15,74,42,.25)' };
const LABEL = { color: C.forest, fontWeight: 600, marginBottom: 4 };

const STATUS_COLORS = {
  pending: C.honey, processing: C.sage, packed: '#A3B18A',
  shipped: '#5E8C8A', delivered: C.forest, cancelled: C.terracotta,
};
const STATUS_ORDER = ['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'];

const ACTIVITY_ICON = {
  order: { icon: ShoppingBag, cls: 'bg-[#3F8F5B]/15 text-[#0F4A2A]' },
  customer: { icon: UserPlus, cls: 'bg-[#E7AE45]/20 text-[#8a6420]' },
  review: { icon: Star, cls: 'bg-[#B07418]/15 text-[#7E4F0C]' },
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
};

/* Shared card shell — crisp white card on the cream admin background */
const Card = ({ className = '', delay = 0, children }) => (
  <motion.section
    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay }}
    className={`rounded-2xl border border-[#E7DAC0] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(15,74,42,.35)] sm:p-6 ${className}`}
  >
    {children}
  </motion.section>
);

const CardHead = ({ title, icon: Icon, to, linkLabel = 'View all' }) => (
  <div className="mb-4 flex items-center justify-between gap-3">
    <h3 className="flex items-center gap-2 font-semibold text-[#0F4A2A]">
      {Icon && <Icon size={17} className="text-[#3F8F5B]" />} {title}
    </h3>
    {to && (
      <Link to={to} className="inline-flex items-center gap-0.5 text-sm font-medium text-[#7E4F0C] hover:underline">
        {linkLabel} <ChevronRight size={15} />
      </Link>
    )}
  </div>
);

const Empty = ({ icon: Icon, text }) => (
  <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <span className="rounded-full bg-[#F3E9D6] p-3 text-[#9C968C]"><Icon size={20} /></span>
    <p className="text-sm text-[#9C968C]">{text}</p>
  </div>
);

/* ── Animated number counter ── */
function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);
  useEffect(() => {
    const from = prevRef.current;
    const to = Number(value) || 0;
    if (from === to) { setDisplay(to); return; }
    prevRef.current = to;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 700, 1);
      setDisplay(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]);
  return <>{Number(display).toLocaleString('en-IN')}</>;
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback((silent) => {
    if (!silent) setError(false);
    setRefreshing(true);
    return api.get('/api/admin/dashboard')
      .then((r) => {
        if (r.data?.data) { setData(r.data.data); setLastUpdated(new Date()); setError(false); }
        else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => { load(false); }, [load]);

  // Keep the numbers live: poll every 30s + refresh on focus / reconnect
  useEffect(() => {
    const t = setInterval(() => load(true), 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [load]);

  if (!data && !error) {
    return (
      <div className="space-y-6">
        <div className="shimmer h-16 rounded-2xl bg-[#F3E9D6]" />
        <div className="shimmer h-32 rounded-2xl bg-[#F3E9D6]" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="shimmer h-[360px] rounded-2xl bg-[#F3E9D6] lg:col-span-2" />
          <div className="shimmer h-[360px] rounded-2xl bg-[#F3E9D6]" />
        </div>
      </div>
    );
  }

  const cards = {
    total_sales: 0, total_orders: 0, total_customers: 0, total_products: 0, low_stock: 0,
    today_sales: 0, pending_orders: 0, avg_order_value: 0, new_customers_7d: 0,
    online_sales: 0, counter_sales: 0, counter_bills: 0, conversion_rate: 0,
    ...(data?.cards || {}),
  };
  const trends = data?.trends || {};

  return (
    <div className="space-y-6">
      {/* ═══ Page header ═══ */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-sm text-[#9C968C]">
            <CalendarDays size={15} />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F4A2A] sm:text-3xl">
            {greeting()}, {user?.name?.split(' ')[0] || 'Admin'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => load(false)} disabled={refreshing}
            title={lastUpdated ? `Updated ${timeAgo(lastUpdated.toISOString())}` : 'Refresh'}
            className="inline-flex items-center gap-2 rounded-full border border-[#E7DAC0] bg-white px-4 py-2 text-sm font-medium text-[#0F4A2A] transition hover:bg-[#F3E9D6] disabled:opacity-60">
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>

          <Link to="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-full bg-[#0F4A2A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#24392d]">
            <Plus size={15} /> Add Product
          </Link>
        </div>
      </motion.div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#B07418]/30 bg-[#B07418]/10 p-4 text-sm text-[#7E4F0C]">
          <AlertTriangle size={18} /> Couldn't load the latest numbers.
          <button onClick={() => load(false)} className="ml-auto font-semibold underline">Try again</button>
        </div>
      )}

      {/* ═══ Key metrics strip ═══ */}
      <Card delay={0.05} className="overflow-hidden !p-0">
        <div className="grid grid-cols-2 gap-px bg-[#E7DAC0] lg:grid-cols-4">
          <Metric icon={IndianRupee} label="Today's revenue" value={inr(cards.today_sales)} tone="honey" />
          <Metric icon={Receipt} label="Total revenue" value={inr(cards.total_sales)} trend={trends.sales} tone="forest" />
          <Metric icon={ShoppingCart} label="Orders" value={<AnimatedNumber value={cards.total_orders} />} trend={trends.orders} tone="sage"
            note={cards.pending_orders > 0 ? `${cards.pending_orders} pending` : null} to="/admin/orders" />
          <Metric icon={Users} label="Customers" value={<AnimatedNumber value={cards.total_customers} />} trend={trends.customers} tone="terracotta" to="/admin/customers" />
        </div>
      </Card>

      {/* ═══ Revenue chart + side panels ═══ */}
      <div className="grid gap-6 lg:grid-cols-3">
        <RevenueChart data={data?.monthly_sales || []} />
        <div className="space-y-6">
          <TodoPanel pending={cards.pending_orders} lowStock={cards.low_stock} />
          <StoreSnapshot cards={cards} />
        </div>
      </div>

      {/* ═══ Recent orders + status ═══ */}
      <div className="grid gap-6 lg:grid-cols-3">
        <RecentOrders orders={data?.recent_orders || []} />
        <StatusBars data={data?.status_breakdown || []} total={cards.total_orders} />
      </div>

      {/* ═══ Products / customers / activity ═══ */}
      <div className="grid gap-6 lg:grid-cols-3">
        <TopProducts products={data?.top_products || []} />
        <RecentCustomers customers={data?.recent_customers || []} />
        <ActivityFeed items={data?.activity || []} />
      </div>
    </div>
  );
}

/* ━━━ Metric cell ━━━ */
const TONES = {
  honey: 'bg-[#E7AE45]/20 text-[#8a6420]',
  forest: 'bg-[#0F4A2A]/10 text-[#0F4A2A]',
  sage: 'bg-[#3F8F5B]/15 text-[#0F4A2A]',
  terracotta: 'bg-[#B07418]/15 text-[#7E4F0C]',
};

function Metric({ icon: Icon, label, value, trend, tone, note, to }) {
  const body = (
    <div className="flex h-full items-start gap-3 bg-white p-5 transition hover:bg-[#FBF6EC] sm:p-6">
      <span className={`shrink-0 rounded-xl p-2.5 ${TONES[tone]}`}><Icon size={20} /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-[#9C968C]">{label}</p>
        <p className="mt-1 truncate text-xl font-bold text-[#2B2B2B] sm:text-2xl">{value}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {trend ? <TrendBadge value={trend} /> : null}
          {note && <span className="rounded-full bg-[#E7AE45]/20 px-2 py-0.5 text-[11px] font-semibold text-[#8a6420]">{note}</span>}
        </div>
      </div>
    </div>
  );
  return to ? <Link to={to} className="block bg-white">{body}</Link> : <div className="bg-white">{body}</div>;
}

function TrendBadge({ value }) {
  const up = value > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${up ? 'bg-[#3F8F5B]/15 text-[#0F4A2A]' : 'bg-[#B07418]/15 text-[#7E4F0C]'}`}>
      {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(value)}% <span className="font-normal opacity-70">vs last month</span>
    </span>
  );
}

/* ━━━ Revenue chart ━━━ */
function RevenueChart({ data: raw }) {
  const rows = useMemo(() => raw.map((m) => {
    const d = new Date(`${m.month}-01T00:00:00`);
    return {
      month: isNaN(d) ? m.month : d.toLocaleDateString('en-IN', { month: 'short' }),
      online: Number(m.revenue) || 0,

      orders: Number(m.orders) || 0,
    };
  }), [raw]);
  const total = rows.reduce((s, r) => s + r.online, 0);

  return (
    <Card delay={0.1} className="lg:col-span-2">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#0F4A2A]">Revenue — last 6 months</h3>
          <p className="mt-0.5 text-2xl font-bold text-[#2B2B2B]">{inr(total)}</p>
        </div>

      </div>
      {total === 0 ? (
        <Empty icon={IndianRupee} text="No sales in the last 6 months yet — revenue will chart here as orders come in." />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={rows} margin={{ top: 10, right: 6, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="gOnline" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={C.forest} stopOpacity={0.28} />
                <stop offset="100%" stopColor={C.forest} stopOpacity={0} />
              </linearGradient>

            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
            <XAxis dataKey="month" stroke={C.axis} fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke={C.axis} fontSize={12} tickLine={false} axisLine={false}
              tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)} />
            <Tooltip contentStyle={TOOLTIP} labelStyle={LABEL} formatter={(v, n) => [inr(v), n]} />
            <Area type="monotone" dataKey="online" name="Revenue" stroke={C.forest} strokeWidth={2.5} fill="url(#gOnline)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

/* ━━━ To-do: what needs attention ━━━ */
function TodoPanel({ pending, lowStock }) {
  const items = [
    pending > 0 && { to: '/admin/orders', icon: Clock, text: `${pending} order${pending > 1 ? 's' : ''} waiting for approval`, cls: 'bg-[#E7AE45]/20 text-[#8a6420]' },
    lowStock > 0 && { to: '/admin/inventory', icon: AlertTriangle, text: `${lowStock} product${lowStock > 1 ? 's' : ''} low on stock`, cls: 'bg-[#B07418]/15 text-[#7E4F0C]' },
  ].filter(Boolean);

  return (
    <Card delay={0.15}>
      <CardHead title="To do" icon={CheckCircle2} />
      {items.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl bg-[#3F8F5B]/10 p-3 text-sm text-[#0F4A2A]">
          <CheckCircle2 size={18} className="text-[#3F8F5B]" /> All caught up — nothing needs attention.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(({ to, icon: Icon, text, cls }) => (
            <Link key={to} to={to} className="flex items-center gap-3 rounded-xl border border-[#E7DAC0] p-3 text-sm transition hover:bg-[#FBF6EC]">
              <span className={`rounded-lg p-2 ${cls}`}><Icon size={16} /></span>
              <span className="flex-1 font-medium text-[#2B2B2B]">{text}</span>
              <ChevronRight size={16} className="text-[#9C968C]" />
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ━━━ Store snapshot (secondary stats) ━━━ */
function StoreSnapshot({ cards }) {
  return (
    <Card delay={0.2}>
      <CardHead title="Store snapshot" icon={Store} to="/admin/reports" linkLabel="Reports" />
      <div className="grid grid-cols-2 gap-2 text-xs">
        <Mini label="Avg order value" value={inr(cards.avg_order_value)} />
        <Mini label="Conversion" value={`${cards.conversion_rate || 0}%`} />
        <Mini label="New customers (7d)" value={cards.new_customers_7d} to="/admin/customers" />
        <Mini label="Products" value={cards.total_products} to="/admin/products" />
      </div>
    </Card>
  );
}

const Mini = ({ label, value, to }) => {
  const inner = (
    <div className="rounded-xl bg-[#FBF6EC] px-3 py-2">
      <p className="text-[#9C968C]">{label}</p>
      <p className="text-sm font-semibold text-[#2B2B2B]">{value}</p>
    </div>
  );
  return to ? <Link to={to} className="block transition hover:opacity-80">{inner}</Link> : inner;
};

/* ━━━ Orders by status (bars — readable even when counts are zero) ━━━ */
function StatusBars({ data: raw, total }) {
  const counts = Object.fromEntries(raw.map((s) => [s.status, Number(s.count) || 0]));
  const max = Math.max(1, ...Object.values(counts));

  return (
    <Card delay={0.25}>
      <CardHead title="Orders by status" icon={Package} to="/admin/orders" />
      <p className="mb-4 text-sm text-[#9C968C]"><span className="text-2xl font-bold text-[#2B2B2B]">{total}</span> total orders</p>
      <div className="space-y-3">
        {STATUS_ORDER.map((s) => (
          <div key={s}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="capitalize text-[#2B2B2B]">{s}</span>
              <span className="font-semibold text-[#2B2B2B]">{counts[s] || 0}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#F3E9D6]">
              <motion.div initial={{ width: 0 }} animate={{ width: `${((counts[s] || 0) / max) * 100}%` }} transition={{ duration: 0.6 }}
                className="h-full rounded-full" style={{ background: STATUS_COLORS[s] }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ━━━ Recent orders ━━━ */
function RecentOrders({ orders }) {
  return (
    <Card delay={0.2} className="lg:col-span-2">
      <CardHead title="Recent orders" icon={ShoppingCart} to="/admin/orders" />
      {orders.length === 0 ? (
        <Empty icon={ShoppingCart} text="No orders yet. New online orders will appear here." />
      ) : (
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#9C968C]">
                <th className="px-2 pb-3 font-medium">Order</th>
                <th className="px-2 pb-3 font-medium">Customer</th>
                <th className="px-2 pb-3 font-medium">Date</th>
                <th className="px-2 pb-3 text-right font-medium">Total</th>
                <th className="px-2 pb-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-[#E7DAC0]/70 transition hover:bg-[#FBF6EC]">
                  <td className="px-2 py-3 font-semibold text-[#0F4A2A]">{o.order_number}</td>
                  <td className="px-2 py-3 text-[#2B2B2B]">{o.customer}</td>
                  <td className="px-2 py-3 text-[#9C968C]">{dateFmt(o.placed_at)}</td>
                  <td className="px-2 py-3 text-right font-semibold text-[#2B2B2B]">{inr(o.total)}</td>
                  <td className="px-2 py-3 text-right">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusColor[o.status] || ''}`}>{o.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ━━━ Top products ━━━ */
function TopProducts({ products }) {
  return (
    <Card delay={0.3}>
      <CardHead title="Top products" icon={Star} to="/admin/reports" linkLabel="Reports" />
      {products.length === 0 ? (
        <Empty icon={Package} text="No sales yet" />
      ) : (
        <div className="space-y-2">
          {products.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#FBF6EC]">
              <span className="w-5 text-center text-sm font-bold text-[#9C968C]">{i + 1}</span>
              {p.image
                ? <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F3E9D6] text-[#9C968C]"><Package size={16} /></span>}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#2B2B2B]">{p.name}</p>
                <p className="text-xs text-[#9C968C]">{p.units_sold} sold</p>
              </div>
              <span className="text-sm font-semibold text-[#0F4A2A]">{inr(p.revenue)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ━━━ Recent customers ━━━ */
function RecentCustomers({ customers }) {
  return (
    <Card delay={0.35}>
      <CardHead title="New customers" icon={UserPlus} to="/admin/customers" />
      {customers.length === 0 ? (
        <Empty icon={Users} text="No customers yet" />
      ) : (
        <div className="space-y-2">
          {customers.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#FBF6EC]">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3F8F5B]/15 text-sm font-bold text-[#0F4A2A]">
                {c.name?.[0]?.toUpperCase() || '?'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#2B2B2B]">{c.name}</p>
                <p className="truncate text-xs text-[#9C968C]">{c.email}</p>
              </div>
              <span className="whitespace-nowrap text-xs text-[#9C968C]">{timeAgo(c.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ━━━ Activity feed ━━━ */
function ActivityFeed({ items }) {
  return (
    <Card delay={0.4}>
      <CardHead title="Recent activity" icon={Activity} />
      {items.length === 0 ? (
        <Empty icon={Activity} text="No recent activity" />
      ) : (
        <div className="space-y-1">
          {items.map((item, i) => {
            const cfg = ACTIVITY_ICON[item.type] || ACTIVITY_ICON.order;
            const Icon = cfg.icon;
            return (
              <div key={i} className="flex items-start gap-3 rounded-xl p-2">
                <span className={`shrink-0 rounded-lg p-1.5 ${cfg.cls}`}><Icon size={14} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#2B2B2B]">{item.title}</p>
                  <p className="truncate text-xs text-[#9C968C]">{item.description}</p>
                </div>
                {item.time && <span className="shrink-0 text-[11px] text-[#9C968C]">{timeAgo(item.time)}</span>}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
