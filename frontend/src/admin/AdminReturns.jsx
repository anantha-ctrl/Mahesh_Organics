import { useEffect, useState } from 'react';
import { Undo2, Check, X, IndianRupee, Clock, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { inr, dateFmt } from '../utils/format';
import { Spinner } from '../components/ui';
import { PageHeader, StatGrid, StatCard, Tabs, SearchBox, StatusBadge, EmptyState, Modal, Field } from './kit';

const FILTERS = ['all', 'requested', 'approved', 'rejected', 'refunded'];

export default function AdminReturns() {
  const [returns, setReturns] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState('');

  const load = () => api.get('/api/admin/returns').then((r) => setReturns(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setReturns([]));
  useEffect(() => { load(); }, []);

  const act = async (rt, status, admin_note = null) => {
    if (status === 'refunded' && !confirm('Mark as refunded? This restocks the items and marks the order returned + refunded.')) return;
    try {
      await api.put(`/api/admin/returns/${rt.id}`, { status, admin_note });
      toast.success(`Return ${status}`);
      setRejecting(null); setNote('');
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (!returns) return <Spinner />;

  const count = (s) => returns.filter((r) => r.status === s).length;
  const term = q.trim().toLowerCase();
  const shown = returns
    .filter((r) => filter === 'all' || r.status === filter)
    .filter((r) => !term || `${r.order_number} ${r.user_name} ${r.user_email}`.toLowerCase().includes(term));
  const refundedValue = returns.filter((r) => r.status === 'refunded').reduce((s, r) => s + Number(r.total || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Returns & refunds" subtitle="Review return requests and issue refunds." />

      <StatGrid>
        <StatCard icon={Undo2} label="All requests" value={returns.length} />
        <StatCard icon={Clock} label="Awaiting review" value={count('requested')} tone="amber" onClick={() => setFilter('requested')} active={filter === 'requested'} />
        <StatCard icon={CheckCircle2} label="Approved" value={count('approved')} tone="sky" onClick={() => setFilter('approved')} active={filter === 'approved'} />
        <StatCard icon={IndianRupee} label="Refunded" value={inr(refundedValue)} tone="emerald" hint={`${count('refunded')} return(s)`} />
      </StatGrid>

      <div className="space-y-3">
        <Tabs items={FILTERS.map((f) => [f, f, f === 'all' ? null : count(f)])} value={filter} onChange={setFilter} />
        <SearchBox value={q} onChange={setQ} placeholder="Search order # or customer…" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Undo2} title="No return requests" subtitle="Customer return requests will appear here." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((rt) => (
            <div key={rt.id} className="card flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{rt.order_number}</p>
                  <p className="truncate text-sm text-gray-500">{rt.user_name} · {rt.user_email}</p>
                </div>
                <StatusBadge status={rt.status} />
              </div>

              <div className="rounded-2xl bg-black/[0.03] p-3 text-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Reason</p>
                <p className="mt-1 text-gray-800">{rt.reason}</p>
                {rt.admin_note && <p className="mt-2 text-xs text-gray-500">Your note: {rt.admin_note}</p>}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <span className="text-lg font-bold">{inr(rt.total)}</span>
                  <span className="ml-2 text-xs text-gray-500">{dateFmt(rt.created_at)} · payment {rt.payment_status}</span>
                </div>
              </div>

              {(rt.status === 'requested' || rt.status === 'approved') && (
                <div className="flex flex-wrap gap-2 border-t border-black/5 pt-4 [&>*]:flex-1">
                  {rt.status === 'requested' && (
                    <>
                      <button onClick={() => act(rt, 'approved')} className="btn-outline justify-center !px-3 !py-2 text-sm"><Check size={14} /> Approve</button>
                      <button onClick={() => { setRejecting(rt); setNote(''); }}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-500 hover:text-white">
                        <X size={14} /> Reject
                      </button>
                    </>
                  )}
                  <button onClick={() => act(rt, 'refunded')} className="btn-gold justify-center !px-3 !py-2 text-sm"><IndianRupee size={14} /> Refund & restock</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <Modal title={`Reject return · ${rejecting.order_number}`} icon={X} onClose={() => setRejecting(null)}
          footer={<>
            <button onClick={() => setRejecting(null)} className="btn-outline flex-1 justify-center !py-2.5">Cancel</button>
            <button onClick={() => act(rejecting, 'rejected', note)} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-rose-500 py-2.5 text-sm font-semibold text-white hover:bg-rose-600">Reject return</button>
          </>}>
          <Field label="Reason (optional)" hint="Shown to the customer.">
            <textarea rows={3} className="input" placeholder="e.g. Seal was opened" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </Modal>
      )}
    </div>
  );
}
