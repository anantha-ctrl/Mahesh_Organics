import { useEffect, useState } from 'react';
import { Truck, Check, X, Clock, ShieldCheck, ShoppingCart, PackageCheck, IndianRupee, RefreshCw, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { inr, dateFmt } from '../utils/format';
import { Spinner } from '../components/ui';
import {
  PageHeader, StatGrid, StatCard, Tabs, SearchBox, Badge, StatusBadge, STATUS_TONE,
  EmptyState, DataTable, Modal, Field, Meta,
} from './kit';

const STATUSES = ['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [all, setAll] = useState(null);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [review, setReview] = useState(null); // order id under payment review
  const [editing, setEditing] = useState(null); // order being updated

  // Load everything once; filter on the client so counts on every tab stay right.
  const load = () => api.get('/api/admin/orders').then((r) => setAll(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setAll([]));
  useEffect(() => { load(); }, []);
  // Poll so new UPI submissions surface without a manual refresh.
  useEffect(() => { const id = setInterval(load, 30000); return () => clearInterval(id); }, []);

  if (!all) return <Spinner />;

  const count = (s) => all.filter((o) => o.status === s).length;
  const awaiting = all.filter((o) => o.payment_approval === 'pending').length;
  const term = q.trim().toLowerCase();
  const rows = all
    .filter((o) => (filter === 'awaiting' ? o.payment_approval === 'pending' : !filter || o.status === filter))
    .filter((o) => !term || `${o.order_number} ${o.customer} ${o.email}`.toLowerCase().includes(term));

  const revenue = all.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0);

  const TAB_ITEMS = [
    ['', 'All', all.length],
    ['awaiting', 'Payment approvals', awaiting],
    ...STATUSES.map((s) => [s, s, count(s)]),
  ];

  const PaymentCell = ({ o }) => (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-1.5">
        <StatusBadge status={o.payment_status} />
        <span className="text-[11px] font-semibold uppercase text-gray-500">{o.payment_method}</span>
      </div>
      {o.payment_method === 'upi' && o.payment_approval === 'pending' && (
        <button onClick={(e) => { e.stopPropagation(); setReview(o.id); }}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-xs font-semibold text-white hover:bg-amber-600">
          <Clock size={12} /> Review payment
        </button>
      )}
      {o.payment_method === 'upi' && ['approved', 'rejected'].includes(o.payment_approval) && (
        <button onClick={(e) => { e.stopPropagation(); setReview(o.id); }}
          className={`text-xs font-medium hover:underline ${o.payment_approval === 'approved' ? 'text-emerald-600' : 'text-rose-500'}`}>
          {o.payment_approval === 'approved' ? 'Verified' : 'Rejected'} · view
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Track, update and ship customer orders."
        actions={<button onClick={load} className="btn-outline !px-4 !py-2 text-sm"><RefreshCw size={15} /> Refresh</button>}
      />

      <StatGrid>
        <StatCard icon={ShoppingCart} label="Total orders" value={all.length} />
        <StatCard icon={Clock} label="Pending" value={count('pending')} tone="amber" onClick={() => setFilter('pending')} active={filter === 'pending'} />
        <StatCard icon={PackageCheck} label="Delivered" value={count('delivered')} tone="emerald" onClick={() => setFilter('delivered')} active={filter === 'delivered'} />
        <StatCard icon={IndianRupee} label="Order value" value={inr(revenue)} tone="honey" hint="Excludes cancelled" />
      </StatGrid>

      <div className="space-y-3">
        <Tabs items={TAB_ITEMS} value={filter} onChange={setFilter} />
        <SearchBox value={q} onChange={setQ} placeholder="Search order #, name or email…" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ShoppingCart} title={all.length ? 'No orders match' : 'No orders yet'}
          subtitle={all.length ? 'Try another tab or search.' : 'New orders from your store will appear here.'} />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(o) => o.id}
          minWidth={900}
          onRowClick={(o) => setEditing(o)}
          columns={[
            { label: 'Order', render: (o) => <span className="font-semibold">{o.order_number}</span> },
            { label: 'Customer', render: (o) => <div className="min-w-0"><p className="font-medium">{o.customer}</p><p className="truncate text-xs text-gray-500">{o.email}</p></div> },
            { label: 'Date', className: 'whitespace-nowrap text-gray-500', render: (o) => dateFmt(o.placed_at) },
            { label: 'Total', className: 'font-semibold whitespace-nowrap', render: (o) => inr(o.total) },
            { label: 'Payment', render: (o) => <PaymentCell o={o} /> },
            { label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            { label: 'Shipment', render: (o) => o.tracking_number
              ? <span className="text-xs"><span className="font-medium">{o.carrier || 'Courier'}</span><br /><span className="text-gray-500">{o.tracking_number}</span></span>
              : <span className="text-xs text-gray-400">Not shipped</span> },
            { label: '', className: 'text-right', render: (o) => (
              <button onClick={(e) => { e.stopPropagation(); setEditing(o); }}
                className="inline-flex items-center gap-1 rounded-xl border border-black/10 px-3 py-1.5 text-xs font-medium transition hover:bg-[#0F4A2A] hover:text-white">
                <Pencil size={12} /> Update
              </button>) },
          ]}
          renderCard={(o) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{o.order_number}</p>
                  <p className="truncate text-sm text-gray-600">{o.customer}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Meta label="Total">{inr(o.total)}</Meta>
                <Meta label="Date">{dateFmt(o.placed_at)}</Meta>
              </div>
              <div className="flex items-end justify-between gap-3">
                <PaymentCell o={o} />
                <span className="inline-flex items-center gap-1 rounded-xl border border-black/10 px-3 py-1.5 text-xs font-medium"><Pencil size={12} /> Update</span>
              </div>
            </div>
          )}
        />
      )}

      {editing && <UpdateOrderModal o={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} onReview={() => { setReview(editing.id); setEditing(null); }} />}
      {review && <PaymentReviewModal id={review} onClose={() => setReview(null)} onDone={() => { setReview(null); load(); }} />}
    </div>
  );
}

/* ---------- Update status + shipment ---------- */
function UpdateOrderModal({ o, onClose, onSaved, onReview }) {
  const [status, setStatus] = useState(o.status);
  const [carrier, setCarrier] = useState(o.carrier || '');
  const [tracking, setTracking] = useState(o.tracking_number || '');
  const [saving, setSaving] = useState(false);
  const dirty = status !== o.status || carrier !== (o.carrier || '') || tracking !== (o.tracking_number || '');

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/api/admin/orders/${o.id}/status`, { status, carrier, tracking_number: tracking });
      toast.success('Order updated — customer notified');
      onSaved();
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  return (
    <Modal title={`Order ${o.order_number}`} icon={ShoppingCart} onClose={onClose}
      footer={<>
        <button onClick={onClose} className="btn-outline flex-1 justify-center !py-2.5">Cancel</button>
        <button onClick={save} disabled={!dirty || saving} className="btn-gold flex-1 justify-center !py-2.5 disabled:opacity-50">
          <Check size={16} /> {saving ? 'Saving…' : 'Save & notify'}
        </button>
      </>}>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 rounded-2xl bg-black/[0.03] p-4">
          <Meta label="Customer">{o.customer}</Meta>
          <Meta label="Total">{inr(o.total)}</Meta>
          <Meta label="Placed">{dateFmt(o.placed_at)}</Meta>
          <Meta label="Payment"><span className="uppercase">{o.payment_method}</span> · <span className="capitalize">{o.payment_status}</span></Meta>
        </div>

        {o.payment_method === 'upi' && o.payment_approval && o.payment_approval !== 'none' && (
          <button onClick={onReview} className="flex w-full items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
            <span className="flex items-center gap-2 font-medium text-amber-800"><ShieldCheck size={16} /> UPI payment: {o.payment_approval}</span>
            <span className="text-xs font-semibold text-amber-800 underline">View proof</span>
          </button>
        )}

        <div>
          <span className="mb-2 block text-sm font-medium text-gray-700">Order status</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {STATUSES.map((s) => (
              <button key={s} type="button" onClick={() => setStatus(s)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium capitalize transition ${status === s ? 'border-[#0F4A2A] bg-[#0F4A2A] text-white' : 'border-black/10 hover:border-[#0F4A2A]'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Courier / carrier"><input className="input" placeholder="e.g. DTDC" value={carrier} onChange={(e) => setCarrier(e.target.value)} /></Field>
          <Field label="Tracking number">
            <div className="relative">
              <Truck size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input pl-10" placeholder="Tracking #" value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </div>
          </Field>
        </div>
        <p className="text-xs text-gray-500">The customer gets an email when you save a new status or tracking number.</p>
      </div>
    </Modal>
  );
}

/* ---------- UPI payment proof ---------- */
function PaymentReviewModal({ id, onClose, onDone }) {
  const [proof, setProof] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => { api.get(`/api/admin/orders/${id}/payment`).then((r) => setProof(r.data.data)).catch(() => {}); }, [id]);

  const act = async (action) => {
    if (action === 'reject' && !note.trim()) return toast.error('Add a short reason for the customer');
    setBusy(action);
    try {
      await api.put(`/api/admin/orders/${id}/payment`, { action, note });
      toast.success(action === 'approve' ? 'Payment approved — order confirmed' : 'Payment rejected — customer notified');
      onDone();
    } catch (err) { toast.error(err.message); } finally { setBusy(''); }
  };

  const done = proof && proof.payment_approval !== 'pending' && proof.payment_approval !== 'none';

  return (
    <Modal title="Verify UPI payment" icon={ShieldCheck} onClose={onClose}
      footer={proof && !done ? <>
        <button onClick={() => act('reject')} disabled={!!busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-rose-500 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50">
          <X size={16} /> {busy === 'reject' ? 'Rejecting…' : 'Reject'}
        </button>
        <button onClick={() => act('approve')} disabled={!!busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-[#0F4A2A] disabled:opacity-50">
          <Check size={16} /> {busy === 'approve' ? 'Approving…' : 'Approve'}
        </button>
      </> : <button onClick={onClose} className="btn-outline w-full justify-center !py-2.5">Close</button>}>
      {!proof ? <Spinner /> : (
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-black/[0.03] p-4">
            <Meta label="Order">{proof.order_number}</Meta>
            <Meta label="Amount"><span className="text-base font-bold text-[#0F4A2A]">{inr(proof.total)}</span></Meta>
            <Meta label="Customer">{proof.customer}</Meta>
            <Meta label="Phone">{proof.phone || '—'}</Meta>
            <Meta label="Txn / Ref ID" className="col-span-2">{proof.payment_txn_id || '—'}</Meta>
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-gray-500">Payment screenshot</span>
            {proof.payment_screenshot
              ? <a href={proof.payment_screenshot} target="_blank" rel="noreferrer">
                  <img src={proof.payment_screenshot} alt="Payment proof" className="max-h-72 w-full rounded-2xl border border-black/10 object-contain" />
                </a>
              : <p className="rounded-xl bg-black/[0.03] p-4 text-center text-gray-500">No screenshot uploaded.</p>}
          </div>
          {done ? (
            <div className="text-center"><Badge tone={STATUS_TONE[proof.payment_approval] || 'gray'}>Payment {proof.payment_approval}{proof.payment_note ? ` · ${proof.payment_note}` : ''}</Badge></div>
          ) : (
            <Field label="Note" hint="Required when rejecting — the customer sees it.">
              <input className="input" placeholder="e.g. Amount didn't match" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
        </div>
      )}
    </Modal>
  );
}
