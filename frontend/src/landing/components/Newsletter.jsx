import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Check, Bell, Gift, ChefHat } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { IMG } from '../lib/content';
import { Eyebrow } from '../lib/brand';

const PERKS = [
  [Bell, 'Fresh-batch alerts'],
  [Gift, 'Members-only offers'],
  [ChefHat, 'Healthy cooking tips'],
];

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await api.post('/api/newsletter', { email });
      setDone(true);
      toast.success('Welcome to the family!');
    } catch (err) { toast.error(err.message || 'Something went wrong'); }
    finally { setLoading(false); }
  };

  return (
    <section className="bg-[#FBF6EC] px-4 py-14 sm:px-10 sm:py-20 lg:px-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto grid max-w-[1400px] grid-cols-1 overflow-hidden rounded-[24px] bg-[#0F4A2A] text-[#F3E9D6] shadow-[0_30px_60px_-30px_rgba(15,74,42,.6)] sm:rounded-[28px] lg:grid-cols-[1.15fr_1fr]"
      >
        <div className="bg-kolam pointer-events-none absolute inset-0 text-white/[0.05]" />
        {/* Copy + form */}
        <div className="relative z-10 min-w-0 p-6 sm:p-12 lg:p-14">
          <Eyebrow dark>Join our family</Eyebrow>
          <h2 className="mt-4 break-words font-display text-[30px] font-semibold leading-[1.05] text-white sm:text-5xl">
            Be first to the next
            <span className="block font-medium italic text-[#E7AE45]">fresh batch.</span>
          </h2>
          <p className="mt-4 max-w-md text-[#F3E9D6]/75">
            Get an email when a new batch comes off the chekku — plus healthy cooking tips and offers just for members.
          </p>

          <ul className="mt-6 flex flex-col gap-2.5 text-sm text-[#F3E9D6]/90 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
            {PERKS.map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-2">
                <span className="rounded-full bg-white/10 p-1.5 text-[#E7AE45]"><Icon size={14} /></span> {label}
              </li>
            ))}
          </ul>

          {done ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-6 py-3.5 text-sm font-medium text-white"
            >
              <Check size={18} className="text-[#E7AE45]" /> You're on the list — watch your inbox.
            </motion.div>
          ) : (
            <form onSubmit={submit} className="mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="h-[52px] min-h-[52px] w-full min-w-0 flex-none rounded-full text-base sm:flex-1 border border-transparent bg-white px-5 sm:px-6 text-[#2B2B2B] outline-none transition placeholder:text-[#9C968C] focus:border-[#E7AE45] focus:ring-4 focus:ring-[#E7AE45]/25"
              />
              <button
                disabled={loading}
                className="inline-flex h-[52px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full sm:w-auto bg-[#E7AE45] px-7 text-sm font-semibold text-[#0F4A2A] ring-1 ring-transparent transition hover:bg-[#093A1F] hover:text-white hover:ring-white/40 disabled:opacity-60"
              >
                {loading ? 'Joining…' : <>Subscribe <Send size={15} /></>}
              </button>
            </form>
          )}
          <p className="mt-3 text-xs text-[#F3E9D6]/55">No spam. Unsubscribe anytime.</p>
        </div>

        {/* Image (desktop) */}
        <div className="relative hidden lg:block">
          <img src={IMG.story} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F4A2A] via-[#0F4A2A]/30 to-transparent" />
        </div>
      </motion.div>
    </section>
  );
}
