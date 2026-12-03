import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from './AuthShell';
import PasswordInput from '../../components/PasswordInput';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(localStorage.getItem('cf_remember') !== '0');
  const [loading, setLoading] = useState(false);

  const goAfterLogin = (user) =>
    navigate(
      user.role === 'admin' ? '/admin'
        : location.state?.from?.pathname || '/',
    );

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    localStorage.setItem('cf_remember', remember ? '1' : '0');
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      goAfterLogin(user);
    } catch (err) {
      if (err.errors?.needs_verification) {
        toast('Please verify your email');
        navigate('/verify-otp', { state: { email: form.email } });
      } else toast.error(err.message);
    } finally { setLoading(false); }
  };

  return (
    <AuthShell eyebrow="Sign in" title="Welcome back" accent="to pure goodness."
      subtitle="Sign in to continue your healthy journey."
      footer={<>Don&apos;t have an account? <Link to="/register" className="font-bold text-gold">Create one</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div className="relative">
          <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F4A2A]/50" />
          <input type="email" required autoComplete="email" className="input pl-11" placeholder="Email address"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <PasswordInput required icon={Lock} placeholder="Password" autoComplete="current-password"
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3D4A40]/80">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0F4A2A]" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-gold">Forgot password?</Link>
        </div>

        <button disabled={loading} className="btn-gold group w-full">
          {loading ? 'Signing in…' : <>Sign In <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
