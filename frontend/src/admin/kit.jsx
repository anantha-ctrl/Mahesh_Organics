/*
 * Shared admin UI kit — one consistent look for every admin page.
 * Deep-green (#0F4A2A) accents, white cards, and mobile-first layouts:
 * tables become cards on phones, modals become bottom sheets.
 */
import { useEffect } from 'react';
import { Search, X } from 'lucide-react';

export const GREEN = '#0F4A2A';

/* ---------- Page header ---------- */
export function PageHeader({ title, subtitle, actions, badge }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[#0F4A2A] sm:text-[30px]">
          <svg width="12" height="15" viewBox="0 0 20 25" aria-hidden="true" className="shrink-0 text-[#E7AE45]">
            <path d="M10 0C10 0 0 11.2 0 16.5 0 21.2 4.5 25 10 25s10-3.8 10-8.5C20 11.2 10 0 10 0Z" fill="currentColor" />
          </svg>
          {title}{badge}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
    </div>
  );
}

/* ---------- Stat cards ---------- */
const TONES = {
  green: 'bg-[#0F4A2A]/10 text-[#0F4A2A]',
  emerald: 'bg-emerald-500/10 text-emerald-600',
  amber: 'bg-amber-500/10 text-amber-600',
  rose: 'bg-rose-500/10 text-rose-600',
  sky: 'bg-sky-500/10 text-sky-600',
  violet: 'bg-violet-500/10 text-violet-600',
  honey: 'bg-[#E7AE45]/20 text-[#8A6516]',
  gray: 'bg-black/5 text-gray-600',
};

export function StatGrid({ children, cols = 4 }) {
  const lg = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' }[cols];
  return <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${lg}`}>{children}</div>;
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'green', active, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick}
      className={`card flex min-w-0 items-center gap-3 p-4 text-left transition sm:p-5 ${onClick ? 'hover:-translate-y-0.5' : ''} ${active ? 'ring-2 ring-[#0F4A2A]' : ''}`}>
      {Icon && <span className={`shrink-0 rounded-xl p-2.5 ${TONES[tone]}`}><Icon size={20} /></span>}
      <span className="min-w-0">
        <span className="block truncate text-xs text-gray-500 sm:text-sm">{label}</span>
        <span className="block truncate text-xl font-bold sm:text-2xl">{value}</span>
        {hint && <span className="block truncate text-[11px] text-gray-500">{hint}</span>}
      </span>
    </Tag>
  );
}

/* ---------- Tabs (scroll sideways on phones) ---------- */
export function Tabs({ items, value, onChange }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-1 rounded-2xl border border-black/10 bg-white p-1">
        {items.map(([key, label, count]) => {
          const on = value === key;
          return (
            <button key={key} onClick={() => onChange(key)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium capitalize transition ${on ? 'bg-[#0F4A2A] text-white shadow-sm' : 'text-gray-600 hover:bg-black/5 hover:text-[#0F4A2A]'}`}>
              {label}
              {count != null && count > 0 && (
                <span className={`rounded-full px-1.5 text-[11px] font-bold ${on ? 'bg-white/20 text-white' : 'bg-[#E7AE45]/30 text-[#7A5A10]'}`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Search ---------- */
export function SearchBox({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative w-full sm:max-w-sm ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
      <input className="input !py-2.5 pl-10 text-sm" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button onClick={() => onChange('')} aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-black/5"><X size={14} /></button>
      )}
    </div>
  );
}

/* ---------- Badges ---------- */
const BADGE = {
  green: 'bg-emerald-500/12 text-emerald-700',
  amber: 'bg-amber-500/15 text-amber-700',
  red: 'bg-rose-500/12 text-rose-600',
  blue: 'bg-sky-500/12 text-sky-700',
  indigo: 'bg-indigo-500/12 text-indigo-600',
  cyan: 'bg-cyan-500/12 text-cyan-700',
  violet: 'bg-violet-500/12 text-violet-600',
  gray: 'bg-black/[0.06] text-gray-600',
  brand: 'bg-[#0F4A2A]/10 text-[#0F4A2A]',
};
export const STATUS_TONE = {
  pending: 'amber', processing: 'blue', packed: 'indigo', shipped: 'cyan', delivered: 'green',
  cancelled: 'red', paid: 'green', failed: 'red', refunded: 'green', void: 'red',
  requested: 'amber', approved: 'blue', rejected: 'red', returned: 'violet',
};
export function Badge({ tone = 'gray', children, dot = true }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ${BADGE[tone] || BADGE.gray}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}
export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status] || 'gray'}>{status}</Badge>;

/* ---------- Empty state ---------- */
export function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      {Icon && <span className="rounded-2xl bg-[#0F4A2A]/10 p-4 text-[#0F4A2A]"><Icon size={26} /></span>}
      <p className="font-semibold">{title}</p>
      {subtitle && <p className="max-w-sm text-sm text-gray-500">{subtitle}</p>}
      {action}
    </div>
  );
}

/* ---------- Icon button ---------- */
export function IconBtn({ title, onClick, danger, children, href, ...rest }) {
  const cls = `inline-flex h-9 w-9 items-center justify-center rounded-xl transition ${danger ? 'text-rose-500 hover:bg-rose-500/10' : 'text-gray-600 hover:bg-[#0F4A2A] hover:text-white'}`;
  if (href) return <a href={href} title={title} aria-label={title} onClick={onClick} className={cls} {...rest}>{children}</a>;
  return <button type="button" title={title} aria-label={title} onClick={onClick} className={cls} {...rest}>{children}</button>;
}

/* ---------- Data list: table on desktop, cards on phones ---------- */
export function DataTable({ columns, rows, rowKey, renderCard, onRowClick, minWidth = 720, dimRow }) {
  return (
    <>
      {/* Phones */}
      <div className="space-y-3 md:hidden">
        {rows.map((r) => (
          <div key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined}
            className={`card p-4 ${onRowClick ? 'cursor-pointer active:scale-[0.99]' : ''} ${dimRow?.(r) ? 'opacity-60' : ''}`}>
            {renderCard(r)}
          </div>
        ))}
      </div>
      {/* Tablet / desktop */}
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-black/5 bg-black/[0.02] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
              {columns.map((c) => <th key={c.label} className={`px-4 py-3 ${c.className || ''}`}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={`align-middle transition ${onRowClick ? 'cursor-pointer hover:bg-[#0F4A2A]/[0.03]' : ''} ${dimRow?.(r) ? 'opacity-60' : ''}`}>
                {columns.map((c) => <td key={c.label} className={`px-4 py-3.5 ${c.className || ''}`}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- Modal: centred on desktop, bottom sheet on phones ---------- */
export function Modal({ title, icon: Icon, onClose, children, footer, size = 'max-w-lg' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${size}`}>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 px-5 py-4">
          <h3 className="flex min-w-0 items-center gap-2 font-semibold">
            {Icon && <Icon size={18} className="shrink-0 text-[#0F4A2A]" />}<span className="truncate">{title}</span>
          </h3>
          <button onClick={onClose} aria-label="Close" className="rounded-xl p-1.5 text-gray-500 hover:bg-black/5"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex gap-2 border-t border-black/5 px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Form field ---------- */
export function Field({ label, hint, required, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}{required && <span className="text-rose-500"> *</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

/* ---------- Small label/value pair ---------- */
export const Meta = ({ label, children, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <span className="block text-[11px] uppercase tracking-wider text-gray-500">{label}</span>
    <span className="block truncate text-sm font-medium">{children}</span>
  </div>
);
