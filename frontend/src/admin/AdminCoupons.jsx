import { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Ticket, Copy, Percent, CalendarClock, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { inr, dateFmt } from '../utils/format';
import { Spinner, Checkbox } from '../components/ui';
import { PageHeader, StatGrid, StatCard, Tabs, Badge, EmptyState, Modal, Field, IconBtn } from './kit';

const blank = { code: '', type: 'percentage', value: '', min_order: 0, max_discount: '', usage_limit: '', first_order_only: 0, expires_at: '', is_active: 1 };

const stateOf = (c) => {
  if (!Number(c.is_active ?? 1)) return 'inactive';
  if (c.expires_at && new Date(String(c.expires_at).slice(0, 10) + 'T23:59:59') < new Date()) return 'expired';
  if (c.usage_limit && Number(c.used_count) >= Number(c.usage_limit)) return 'used up';
  return 'active';
};
const STATE_TONE = { active: 'green', expired: 'red', 'used up': 'amber', inactive: 'gray' };

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(blank);
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState('all');

  const load = () => api.get('/api/admin/coupons').then((r) => setCoupons(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setCoupons([]));
  useEffect(() => { load(); }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const close = () => { setForm(blank); setEditId(null); setShow(false); };
  const startAdd = () => { setForm(blank); setEditId(null); setShow(true); };
  const startEdit = (c) => {
    setEditId(c.id);
    setForm({
      code: c.code, type: c.type, value: c.value, min_order: c.min_order ?? 0,
      max_discount: c.max_discount ?? '', usage_limit: c.usage_limit ?? '',
      first_order_only: c.first_order_only ?? 0,
      expires_at: c.expires_at ? String(c.expires_at).slice(0, 10) : '', is_active: c.is_active ?? 1,
    });
    setShow(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/api/admin/coupons/${editId}`, form).catch(async (err) => {
          if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/coupons/${editId}`, form);
          throw err;
        });
        toast.success('Coupon updated');
      } else {
        await api.post('/api/admin/coupons', form);
        toast.success('Coupon created');
      }
      close(); load();
    } catch (err) { toast.error(err.message); }
  };

  const del = async (id) => {
    if (!confirm('Delete coupon?')) return;
    try {
      await api.delete(`/api/admin/coupons/${id}`).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/coupons/${id}/delete`);
        throw err;
      });
      toast.success('Deleted');
      if (editId === id) close();
      load();
    } catch (err) { toast.error(err.message); }
  };

  const copy = (code) => { navigator.clipboard?.writeText(code); toast.success(`${code} copied`); };

  if (!coupons) return <Spinner />;

  const n = (s) => coupons.filter((c) => stateOf(c) === s).length;
  const totalUses = coupons.reduce((s, c) => s + Number(c.used_count || 0), 0);
  const shown = coupons.filter((c) => filter === 'all' || stateOf(c) === filter);

  return (
    <div className="space-y-6">
      <PageHeader title="Coupons" subtitle="Discount codes customers can apply at checkout."
        actions={<button onClick={startAdd} className="btn-gold !py-2 text-sm"><Plus size={16} /> Add coupon</button>} />

      <StatGrid>
        <StatCard icon={Ticket} label="All coupons" value={coupons.length} />
        <StatCard icon={CheckCircle2} label="Active" value={n('active')} tone="emerald" onClick={() => setFilter('active')} active={filter === 'active'} />
        <StatCard icon={CalendarClock} label="Expired" value={n('expired')} tone="rose" onClick={() => setFilter('expired')} active={filter === 'expired'} />
        <StatCard icon={Percent} label="Times used" value={totalUses} tone="honey" />
      </StatGrid>

      <Tabs value={filter} onChange={setFilter}
        items={[['all', 'All', coupons.length], ['active', 'Active', n('active')], ['expired', 'Expired', n('expired')], ['used up', 'Used up', n('used up')], ['inactive', 'Inactive', n('inactive')]]} />

      {shown.length === 0 ? (
        <EmptyState icon={Ticket} title={coupons.length ? 'No coupons here' : 'No coupons yet'}
          subtitle={coupons.length ? 'Try another tab.' : 'Create a code like WELCOME10 to reward new customers.'}
          action={!coupons.length && <button onClick={startAdd} className="btn-gold !py-2 text-sm"><Plus size={16} /> Add coupon</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const st = stateOf(c);
            const pct = c.usage_limit ? Math.min(100, (Number(c.used_count) / Number(c.usage_limit)) * 100) : 0;
            return (
              <div key={c.id} className={`card overflow-hidden ${st === 'active' ? '' : 'opacity-75'}`}>
                {/* Ticket top */}
                <div className="relative bg-[#0F4A2A] px-5 py-4 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-3xl font-bold leading-none">{c.type === 'percentage' ? `${Number(c.value)}%` : inr(c.value)}</p>
                      <p className="mt-1 text-xs text-white/70">OFF{c.max_discount ? ` · up to ${inr(c.max_discount)}` : ''}</p>
                    </div>
                    <Badge tone={STATE_TONE[st]}>{st}</Badge>
                  </div>
                  <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full bg-[#FBF6EC]" />
                  <span className="absolute -bottom-2.5 -right-2.5 h-5 w-5 rounded-full bg-[#FBF6EC]" />
                </div>
                <div className="space-y-3 border-t-2 border-dashed border-black/10 p-5">
                  <button onClick={() => copy(c.code)} title="Copy code"
                    className="flex w-full items-center justify-between rounded-xl border border-[#0F4A2A]/20 bg-[#0F4A2A]/[0.04] px-3 py-2 font-mono text-sm font-bold tracking-wider text-[#0F4A2A] transition hover:bg-[#0F4A2A] hover:text-white">
                    {c.code} <Copy size={14} />
                  </button>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                    <span>Min order: <b className="text-gray-800">{inr(c.min_order)}</b></span>
                    <span>Expires: <b className="text-gray-800">{c.expires_at ? dateFmt(c.expires_at) : 'Never'}</b></span>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-gray-600">
                      <span>Used {c.used_count}{c.usage_limit ? ` of ${c.usage_limit}` : ' times'}</span>
                      {Number(c.first_order_only) ? <span className="font-medium text-[#8A6516]">First order only</span> : null}
                    </div>
                    {c.usage_limit ? <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/5"><div className="h-full rounded-full bg-[#E7AE45]" style={{ width: `${pct}%` }} /></div> : null}
                  </div>
                  <div className="flex justify-end gap-1 border-t border-black/5 pt-3">
                    <IconBtn title="Edit" onClick={() => startEdit(c)}><Pencil size={15} /></IconBtn>
                    <IconBtn title="Delete" danger onClick={() => del(c.id)}><Trash2 size={15} /></IconBtn>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {show && (
        <Modal title={editId ? `Edit coupon ${form.code}` : 'New coupon'} icon={Ticket} onClose={close}
          footer={<>
            <button type="button" onClick={close} className="btn-outline flex-1 justify-center !py-2.5">Cancel</button>
            <button form="coupon-form" className="btn-gold flex-1 justify-center !py-2.5">{editId ? 'Save changes' : 'Create coupon'}</button>
          </>}>
          <form id="coupon-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" required hint={editId ? 'The code cannot be changed.' : 'Letters and numbers, e.g. WELCOME10'} className="sm:col-span-2">
              <input required disabled={!!editId} className="input font-mono uppercase tracking-wider disabled:opacity-60" placeholder="WELCOME10"
                value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} />
            </Field>
            <Field label="Discount type">
              <div className="grid grid-cols-2 gap-2">
                {[['percentage', '% Percent'], ['fixed', '₹ Fixed']].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => set('type', v)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${form.type === v ? 'border-[#0F4A2A] bg-[#0F4A2A] text-white' : 'border-black/10 hover:border-[#0F4A2A]'}`}>{l}</button>
                ))}
              </div>
            </Field>
            <Field label={form.type === 'percentage' ? 'Discount (%)' : 'Discount (₹)'} required>
              <input type="number" min="0" required className="input" value={form.value} onChange={(e) => set('value', e.target.value)} />
            </Field>
            <Field label="Minimum order (₹)"><input type="number" min="0" className="input" value={form.min_order} onChange={(e) => set('min_order', e.target.value)} /></Field>
            <Field label="Max discount (₹)" hint="Optional cap for % coupons."><input type="number" min="0" className="input" value={form.max_discount} onChange={(e) => set('max_discount', e.target.value)} /></Field>
            <Field label="Usage limit" hint="Leave empty for unlimited."><input type="number" min="0" className="input" value={form.usage_limit} onChange={(e) => set('usage_limit', e.target.value)} /></Field>
            <Field label="Expires on" hint="Leave empty to never expire."><input type="date" className="input" value={form.expires_at} onChange={(e) => set('expires_at', e.target.value)} /></Field>
            <div className="space-y-3 rounded-2xl bg-black/[0.03] p-4 text-sm sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox checked={!!Number(form.first_order_only)} onChange={(e) => set('first_order_only', e.target.checked ? 1 : 0)} />
                First order only <span className="text-gray-500">— new customers</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox checked={!!Number(form.is_active)} onChange={(e) => set('is_active', e.target.checked ? 1 : 0)} /> Active
              </label>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
