import { useEffect, useRef, useState } from 'react';
import { Download, FileText, FileSpreadsheet, FileDown, ChevronDown, Users, UserPlus, IndianRupee, ShoppingBag, Mail, Phone, User } from 'lucide-react';
import api from '../api/client';
import { inr, dateFmt } from '../utils/format';
import { exportCsv, exportExcel, exportPdf } from '../utils/csv';
import { Spinner } from '../components/ui';
import { PageHeader, StatGrid, StatCard, SearchBox, EmptyState, DataTable, Modal, Meta, StatusBadge } from './kit';

const isGeneratedEmail = (email, phone) => email && phone && email.startsWith(phone) && email.endsWith('@maheshorganics.com');
const Avatar = ({ name, size = 'h-10 w-10' }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-[#0F4A2A]/10 font-semibold text-[#0F4A2A]`}>
    {(name || '?').trim().charAt(0).toUpperCase()}
  </span>
);

export default function AdminCustomers() {
  const [customers, setCustomers] = useState(null);
  const [detail, setDetail] = useState(null);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef(null);

  useEffect(() => { api.get('/api/admin/customers').then((r) => setCustomers(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setCustomers([])); }, []);
  const open = (c) => api.get(`/api/admin/customers/${c.id}`).then((r) => setDetail(r.data.data)).catch(() => {});

  useEffect(() => {
    const onClick = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const exportCols = [
    { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' },
    { key: 'orders', label: 'Orders' }, { key: 'spent', label: 'Spent (₹)' }, { key: 'joined', label: 'Joined' },
  ];
  const doExport = (fmt) => {
    const rows = (customers || []).map((c) => ({
      name: c.name || '', email: isGeneratedEmail(c.email, c.phone) ? '' : (c.email || ''), phone: c.phone || '',
      orders: c.order_count ?? 0, spent: Number(c.total_spent || 0), joined: dateFmt(c.created_at),
    }));
    if (!rows.length) return;
    if (fmt === 'csv') exportCsv('customers', rows, exportCols);
    if (fmt === 'excel') exportExcel('customers', rows, exportCols);
    if (fmt === 'pdf') exportPdf('Customers', rows, exportCols);
    setMenu(false);
  };

  if (!customers) return <Spinner />;

  const term = q.trim().toLowerCase();
  const shown = customers.filter((c) => !term || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(term));
  const spent = customers.reduce((s, c) => s + Number(c.total_spent || 0), 0);
  const buyers = customers.filter((c) => Number(c.order_count) > 0).length;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const newThisMonth = customers.filter((c) => new Date(c.created_at) >= monthStart).length;
  const emailOf = (c) => (isGeneratedEmail(c.email, c.phone) ? '' : c.email);

  return (
    <div className="space-y-6">
      <PageHeader title="Customers" subtitle="Everyone who has an account in your store."
        actions={
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenu((v) => !v)} className="btn-outline w-full !py-2 text-sm" disabled={!customers.length}>
              <Download size={16} /> Export <ChevronDown size={14} />
            </button>
            {menu && (
              <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-2xl border border-black/10 bg-white p-1 shadow-xl">
                {[['csv', FileText, 'CSV'], ['excel', FileSpreadsheet, 'Excel'], ['pdf', FileDown, 'PDF']].map(([k, I, l]) => (
                  <button key={k} onClick={() => doExport(k)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[#0F4A2A] hover:text-white">
                    <I size={16} /> {l}
                  </button>
                ))}
              </div>
            )}
          </div>
        } />

      <StatGrid>
        <StatCard icon={Users} label="Customers" value={customers.length} />
        <StatCard icon={UserPlus} label="New this month" value={newThisMonth} tone="sky" />
        <StatCard icon={ShoppingBag} label="Have ordered" value={buyers} tone="emerald" />
        <StatCard icon={IndianRupee} label="Total spent" value={inr(spent)} tone="honey" />
      </StatGrid>

      <SearchBox value={q} onChange={setQ} placeholder="Search name, email or phone…" />

      {shown.length === 0 ? (
        <EmptyState icon={Users} title={customers.length ? 'No customers match' : 'No customers yet'}
          subtitle={customers.length ? 'Try a different search.' : 'Customers appear here once they sign up.'} />
      ) : (
        <DataTable
          rows={shown}
          rowKey={(c) => c.id}
          onRowClick={open}
          minWidth={720}
          columns={[
            { label: 'Customer', render: (c) => (
              <div className="flex items-center gap-3"><Avatar name={c.name} />
                <div className="min-w-0"><p className="font-medium">{c.name}</p><p className="truncate text-xs text-gray-500">{emailOf(c) || '—'}</p></div>
              </div>) },
            { label: 'Phone', className: 'text-gray-600', render: (c) => c.phone || '—' },
            { label: 'Orders', render: (c) => c.order_count },
            { label: 'Spent', className: 'font-semibold', render: (c) => inr(c.total_spent) },
            { label: 'Joined', className: 'whitespace-nowrap text-gray-500', render: (c) => dateFmt(c.created_at) },
          ]}
          renderCard={(c) => (
            <div className="flex items-center gap-3">
              <Avatar name={c.name} size="h-11 w-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.name}</p>
                <p className="truncate text-xs text-gray-500">{c.phone || emailOf(c) || '—'}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold">{inr(c.total_spent)}</p>
                <p className="text-xs text-gray-500">{c.order_count} order{Number(c.order_count) === 1 ? '' : 's'}</p>
              </div>
            </div>
          )}
        />
      )}

      {detail && (
        <Modal title={detail.name} icon={User} onClose={() => setDetail(null)}>
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={detail.name} size="h-14 w-14 text-xl" />
              <div className="min-w-0 space-y-1 text-sm">
                <p className="flex items-center gap-2 truncate text-gray-600"><Mail size={14} /> {emailOf(detail) || 'No email'}</p>
                <p className="flex items-center gap-2 text-gray-600"><Phone size={14} /> {detail.phone || 'No phone'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-black/[0.03] p-4">
              <Meta label="Orders">{detail.orders.length}</Meta>
              <Meta label="Total spent">{inr(detail.orders.reduce((s, o) => s + Number(o.total || 0), 0))}</Meta>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold">Order history</h4>
              <div className="space-y-2">
                {detail.orders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3 rounded-2xl border border-black/5 p-3 text-sm">
                    <span className="min-w-0 truncate font-semibold">{o.order_number}</span>
                    <StatusBadge status={o.status} />
                    <span className="shrink-0 font-semibold">{inr(o.total)}</span>
                  </div>
                ))}
                {detail.orders.length === 0 && <p className="rounded-2xl bg-black/[0.03] p-4 text-center text-sm text-gray-500">No orders yet.</p>}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
