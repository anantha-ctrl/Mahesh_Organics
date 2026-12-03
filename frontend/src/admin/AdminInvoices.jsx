import { useEffect, useMemo, useState } from 'react';
import { FileText, Printer, Eye, RefreshCw, Receipt, Trash2, CalendarDays, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { inr, dateFmt } from '../utils/format';
import { printInvoice, printBill } from '../utils/invoice';
import { Spinner } from '../components/ui';
import { PageHeader, StatGrid, StatCard, Tabs, SearchBox, StatusBadge, EmptyState, DataTable, Modal, IconBtn, Meta } from './kit';

export default function AdminInvoices() {
  const [data, setData] = useState(null);
  const [billConfig, setBillConfig] = useState({});
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [active, setActive] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = (silent) => {
    if (!silent) setData(null);
    setRefreshing(true);
    return api.get('/api/admin/invoices')
      .then((r) => setData(r.data.data))
      .catch(() => setData({ invoices: [], stats: {} }))
      .finally(() => setRefreshing(false));
  };

  const del = async (invoice) => {
    if (!confirm(`Delete invoice ${invoice.number}?`)) return;
    try {
      await api.delete(`/api/admin/invoices/${invoice.source}/${invoice.id}`).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/invoices/${invoice.source}/${invoice.id}/delete`);
        throw err;
      });
      toast.success(`Invoice ${invoice.number} deleted`);
      load(true);
    } catch (err) { toast.error(err.message || 'Failed to delete invoice'); }
  };

  useEffect(() => {
    load(false);
    api.get('/api/admin/billing/config').then((r) => setBillConfig(r.data.data)).catch(() => {});
  }, []);
  useEffect(() => { const t = setInterval(() => load(true), 60000); return () => clearInterval(t); }, []);

  const invoices = data?.invoices || [];
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return invoices.filter((i) => (status === 'all' || i.status === status)
      && (!term || `${i.number} ${i.customer} ${i.email}`.toLowerCase().includes(term)));
  }, [invoices, status, q]);

  if (!data) return <Spinner />;

  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const valid = invoices.filter((i) => !['cancelled', 'void'].includes(i.status));
  const revenue = valid.reduce((s, i) => s + Number(i.total || 0), 0);
  const thisMonth = valid.filter((i) => new Date(i.date) >= monthStart);
  const statuses = [...new Set(invoices.map((i) => i.status))];

  return (
    <div className="space-y-6">
      <PageHeader title="Invoices" subtitle="Tax invoices for every online order — view, print or download."
        actions={<button onClick={() => load(false)} disabled={refreshing} className="btn-outline !px-4 !py-2 text-sm disabled:opacity-50">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh</button>} />

      <StatGrid>
        <StatCard icon={FileText} label="Invoices" value={invoices.length} />
        <StatCard icon={IndianRupee} label="Invoiced value" value={inr(revenue)} tone="honey" hint="Excludes cancelled" />
        <StatCard icon={CalendarDays} label="This month" value={thisMonth.length} tone="sky" />
        <StatCard icon={Receipt} label="Month value" value={inr(thisMonth.reduce((s, i) => s + Number(i.total || 0), 0))} tone="emerald" />
      </StatGrid>

      <div className="space-y-3">
        {statuses.length > 1 && (
          <Tabs value={status} onChange={setStatus}
            items={[['all', 'All', invoices.length], ...statuses.map((s) => [s, s, invoices.filter((i) => i.status === s).length])]} />
        )}
        <SearchBox value={q} onChange={setQ} placeholder="Search invoice # or customer…" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={FileText} title="No invoices" subtitle="Invoices are created automatically for each online order." />
      ) : (
        <DataTable
          rows={shown}
          rowKey={(i) => `${i.source}-${i.id}`}
          dimRow={(i) => ['void', 'cancelled'].includes(i.status)}
          minWidth={760}
          columns={[
            { label: 'Invoice', render: (i) => <span className="font-mono text-xs font-semibold">{i.number}</span> },
            { label: 'Customer', render: (i) => i.customer },
            { label: 'Items', className: 'text-center', render: (i) => i.items },
            { label: 'Total', className: 'font-semibold whitespace-nowrap', render: (i) => inr(i.total) },
            { label: 'Payment', className: 'uppercase text-xs font-semibold text-gray-600', render: (i) => i.payment_method },
            { label: 'Status', render: (i) => <StatusBadge status={i.status} /> },
            { label: 'Date', className: 'whitespace-nowrap text-gray-500', render: (i) => dateFmt(i.date) },
            { label: '', className: 'text-right', render: (i) => <Actions i={i} /> },
          ]}
          renderCard={(i) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold">{i.number}</p>
                  <p className="truncate text-sm text-gray-600">{i.customer}</p>
                </div>
                <StatusBadge status={i.status} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Meta label="Total">{inr(i.total)}</Meta>
                <Meta label="Items">{i.items}</Meta>
                <Meta label="Date">{dateFmt(i.date)}</Meta>
              </div>
              <div className="flex justify-end border-t border-black/5 pt-2"><Actions i={i} /></div>
            </div>
          )}
        />
      )}

      {active && <InvoiceModal invoice={active} config={billConfig} onClose={() => setActive(null)} />}
    </div>
  );

  function Actions({ i }) {
    return (
      <div className="inline-flex gap-1">
        <IconBtn title="View" onClick={() => setActive(i)}><Eye size={15} /></IconBtn>
        <PrintButton invoice={i} config={billConfig} />
        <IconBtn title="Delete" danger onClick={() => del(i)}><Trash2 size={15} /></IconBtn>
      </div>
    );
  }
}

/** Fetches the full record and prints it. */
async function fetchFull(invoice) {
  if (invoice.source === 'online') {
    const { data } = await api.get(`/api/admin/invoices/order/${invoice.id}`);
    return data.data;
  }
  const { data } = await api.get(`/api/admin/billing/${invoice.id}`);
  return data.data;
}
const doPrint = (invoice, full, config) => (invoice.source === 'online' ? printInvoice(full) : printBill(full, config));

function PrintButton({ invoice, config }) {
  const [busy, setBusy] = useState(false);
  const print = async () => {
    setBusy(true);
    try { doPrint(invoice, await fetchFull(invoice), config); } catch { toast.error('Could not load invoice'); } finally { setBusy(false); }
  };
  return <IconBtn title="Print" onClick={print} disabled={busy}><Printer size={15} className={busy ? 'animate-pulse' : ''} /></IconBtn>;
}

function InvoiceModal({ invoice, config, onClose }) {
  const [full, setFull] = useState(null);
  useEffect(() => { fetchFull(invoice).then(setFull).catch(() => setFull(false)); }, [invoice]);

  const isOnline = invoice.source === 'online';
  const items = full?.items || [];
  const number = full?.order_number || full?.bill_number || invoice.number;

  return (
    <Modal title={`Invoice ${number}`} icon={FileText} onClose={onClose}
      footer={full ? <>
        <button onClick={onClose} className="btn-outline flex-1 justify-center !py-2.5">Close</button>
        <button onClick={() => doPrint(invoice, full, config)} className="btn-gold flex-1 justify-center !py-2.5"><Printer size={16} /> Print</button>
      </> : null}>
      {!full ? (full === false ? <p className="text-sm text-rose-500">Could not load this invoice.</p> : <Spinner />) : (
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-black/[0.03] p-4">
            <Meta label="Customer">{invoice.customer}</Meta>
            <Meta label="Date">{dateFmt(isOnline ? full.placed_at : full.created_at)}</Meta>
          </div>
          <div className="divide-y divide-black/5">
            {items.map((it, idx) => (
              <div key={idx} className="flex justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="font-medium">{it.product_name}</span>
                  {it.size ? <span className="text-gray-500"> · {it.size}</span> : null}
                  <span className="block text-xs text-gray-500">Qty {it.quantity}</span>
                </span>
                <span className="shrink-0 font-medium">{inr(it.line_total)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 rounded-2xl border border-black/5 p-4">
            <Row label="Subtotal" value={inr(full.subtotal)} />
            {full.discount > 0 && <Row label="Discount" value={`− ${inr(full.discount)}`} accent="text-rose-500" />}
            {isOnline ? <Row label="Shipping" value={full.shipping_fee ? inr(full.shipping_fee) : 'Free'} />
              : full.tax_amount > 0 && <Row label={`Tax (${full.tax_pct}%)`} value={inr(full.tax_amount)} />}
            <div className="flex justify-between border-t border-black/5 pt-2 text-base font-bold"><span>Total</span><span className="text-[#0F4A2A]">{inr(full.total)}</span></div>
            <Row label={`Payment (${full.payment_method})`} value={isOnline ? full.payment_status : inr(full.paid)} />
          </div>
        </div>
      )}
    </Modal>
  );
}

const Row = ({ label, value, accent }) => (
  <div className="flex justify-between text-gray-600"><span className="capitalize">{label}</span><span className={accent || ''}>{value}</span></div>
);
