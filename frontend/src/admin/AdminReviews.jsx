import { useEffect, useState } from 'react';
import { Star, Eye, EyeOff, Trash2, MessageSquareText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { dateFmt } from '../utils/format';
import { Spinner } from '../components/ui';
import { PageHeader, StatGrid, StatCard, Tabs, SearchBox, Badge, EmptyState, IconBtn } from './kit';

const Stars = ({ n, size = 15 }) => (
  <span className="flex">
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= n ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />)}
  </span>
);

export default function AdminReviews() {
  const [reviews, setReviews] = useState(null);
  const [filter, setFilter] = useState('all'); // all | visible | hidden | 1..5
  const [q, setQ] = useState('');

  const load = () => api.get('/api/admin/reviews').then((r) => setReviews(Array.isArray(r.data.data) ? r.data.data : [])).catch(() => setReviews([]));
  useEffect(() => { load(); }, []);

  const toggleHide = async (rv) => {
    const body = { is_hidden: rv.is_hidden ? 0 : 1 };
    try {
      await api.put(`/api/admin/reviews/${rv.id}`, body).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/reviews/${rv.id}`, body);
        throw err;
      });
      toast.success(rv.is_hidden ? 'Review restored' : 'Review hidden');
      load();
    } catch (e) { toast.error(e.message); }
  };

  const del = async (id) => {
    if (!confirm('Delete this review permanently?')) return;
    try {
      await api.delete(`/api/admin/reviews/${id}`).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/reviews/${id}/delete`);
        throw err;
      });
      toast.success('Review deleted');
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (!reviews) return <Spinner />;

  const avg = reviews.length ? reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length : 0;
  const hidden = reviews.filter((r) => Number(r.is_hidden)).length;
  const low = reviews.filter((r) => Number(r.rating) <= 2).length;
  const term = q.trim().toLowerCase();
  const shown = reviews
    .filter((r) => filter === 'all' ? true : filter === 'visible' ? !Number(r.is_hidden) : filter === 'hidden' ? Number(r.is_hidden) : filter === 'low' ? Number(r.rating) <= 2 : true)
    .filter((r) => !term || `${r.product_name} ${r.user_name} ${r.title} ${r.comment}`.toLowerCase().includes(term));

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" subtitle="What customers say about your oils." />

      <StatGrid>
        <StatCard icon={MessageSquareText} label="All reviews" value={reviews.length} />
        <StatCard icon={Star} label="Average rating" value={avg ? avg.toFixed(1) : '—'} tone="honey" hint="out of 5" />
        <StatCard icon={Star} label="1–2 star" value={low} tone="rose" onClick={() => setFilter('low')} active={filter === 'low'} />
        <StatCard icon={EyeOff} label="Hidden" value={hidden} tone="gray" onClick={() => setFilter('hidden')} active={filter === 'hidden'} />
      </StatGrid>

      <div className="space-y-3">
        <Tabs value={filter} onChange={setFilter}
          items={[['all', 'All', reviews.length], ['visible', 'Visible', reviews.length - hidden], ['hidden', 'Hidden', hidden], ['low', 'Low rated', low]]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search product, customer or text…" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Star} title="No reviews" subtitle="Customer reviews appear here once orders are delivered and rated." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((r) => (
            <div key={r.id} className={`card flex flex-col gap-3 p-5 ${Number(r.is_hidden) ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Stars n={Number(r.rating)} />
                  <p className="mt-1.5 truncate text-sm font-medium text-[#0F4A2A]">{r.product_name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {Number(r.is_hidden) ? <Badge tone="gray">Hidden</Badge> : null}
                  <IconBtn title={Number(r.is_hidden) ? 'Show on store' : 'Hide from store'} onClick={() => toggleHide(r)}>
                    {Number(r.is_hidden) ? <Eye size={15} /> : <EyeOff size={15} />}
                  </IconBtn>
                  <IconBtn title="Delete" danger onClick={() => del(r.id)}><Trash2 size={15} /></IconBtn>
                </div>
              </div>
              {(r.title || r.comment) && (
                <div>
                  {r.title && <p className="font-semibold">{r.title}</p>}
                  {r.comment && <p className="mt-1 text-sm leading-relaxed text-gray-600">{r.comment}</p>}
                </div>
              )}
              <p className="mt-auto border-t border-black/5 pt-3 text-xs text-gray-500">
                <span className="font-medium text-gray-700">{r.user_name}</span> · {dateFmt(r.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
