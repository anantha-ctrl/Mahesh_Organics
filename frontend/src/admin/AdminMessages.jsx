import { useEffect, useState } from 'react';
import { Mail, MailOpen, Trash2, Reply, Inbox } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { Spinner } from '../components/ui';
import { PageHeader, Tabs, SearchBox, Badge, EmptyState, IconBtn } from './kit';

const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function AdminMessages() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all'); // all | unread | read
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);

  const load = () => api.get('/api/admin/messages').then((r) => setData(r.data.data)).catch(() => setData({ messages: [], unread: 0 }));
  useEffect(() => { load(); }, []);

  const setRead = async (m, read) => {
    try {
      await api.put(`/api/admin/messages/${m.id}`, { is_read: read ? 1 : 0 }).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/messages/${m.id}`, { is_read: read ? 1 : 0 });
        throw err;
      });
      load();
    } catch (e) { toast.error(e.message); }
  };

  const del = async (id) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.delete(`/api/admin/messages/${id}`).catch(async (err) => {
        if (err.response?.status === 403 || !err.response) return api.post(`/api/admin/messages/${id}/delete`);
        throw err;
      });
      toast.success('Message deleted');
      load();
    } catch (e) { toast.error(e.message); }
  };

  if (!data) return <Spinner />;
  const msgs = data.messages || [];
  const term = q.trim().toLowerCase();
  const shown = msgs
    .filter((m) => (filter === 'unread' ? !Number(m.is_read) : filter === 'read' ? Number(m.is_read) : true))
    .filter((m) => !term || `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(term));

  const expand = (m) => {
    setOpenId((id) => (id === m.id ? null : m.id));
    if (!Number(m.is_read)) setRead(m, true);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle="Contact-form enquiries from your store."
        badge={data.unread > 0 && <Badge tone="amber">{data.unread} new</Badge>} />

      <div className="space-y-3">
        <Tabs value={filter} onChange={setFilter}
          items={[['all', 'All', msgs.length], ['unread', 'Unread', data.unread], ['read', 'Read', msgs.length - (data.unread || 0)]]} />
        <SearchBox value={q} onChange={setQ} placeholder="Search name, email or text…" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Inbox} title="No messages" subtitle="Contact form submissions will appear here." />
      ) : (
        <div className="card divide-y divide-black/5 overflow-hidden">
          {shown.map((m) => {
            const unread = !Number(m.is_read);
            const isOpen = openId === m.id;
            return (
              <div key={m.id} className={unread ? 'bg-[#E7AE45]/[0.08]' : ''}>
                <button onClick={() => expand(m)} className="flex w-full items-start gap-3 px-4 py-4 text-left sm:px-5">
                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold ${unread ? 'bg-[#0F4A2A] text-white' : 'bg-black/5 text-gray-600'}`}>
                    {(m.name || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={`truncate text-sm ${unread ? 'font-bold' : 'font-medium'}`}>{m.name}</span>
                      <span className="shrink-0 text-[11px] text-gray-500">{when(m.created_at)}</span>
                    </span>
                    <span className={`block truncate text-sm ${unread ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{m.subject || 'New message'}</span>
                    {!isOpen && <span className="block truncate text-xs text-gray-500">{m.message}</span>}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 sm:px-5 sm:pl-[72px]">
                    <p className="whitespace-pre-wrap rounded-2xl bg-black/[0.03] p-4 text-sm leading-relaxed text-gray-700">{m.message}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <a href={`mailto:${m.email}`} className="truncate text-xs text-gray-500 hover:text-[#0F4A2A]">{m.email}</a>
                      <div className="flex gap-1">
                        <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message'))}`}
                          className="btn-gold !px-4 !py-1.5 text-xs"><Reply size={14} /> Reply</a>
                        <IconBtn title={unread ? 'Mark read' : 'Mark unread'} onClick={() => setRead(m, unread)}>
                          {unread ? <MailOpen size={15} /> : <Mail size={15} />}
                        </IconBtn>
                        <IconBtn title="Delete" danger onClick={() => del(m.id)}><Trash2 size={15} /></IconBtn>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
