import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from './AuthShell';
import PasswordInput from '../../components/PasswordInput';
import PasswordStrength from '../../components/PasswordStrength';
import api from '../../api/client';

/**
 * Forgot password — 3 steps on one page:
 *   1. email     → backend emails a 6-digit code
 *   2. otp       → code verified, backend returns a one-time reset token
 *   3. password  → new password saved with that token
 */
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [form, setForm] = useState({ password: '', password_confirmation: '' });
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const refs = useRef([]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const t = setInterval(() => setTimer((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const sendCode = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { email });
      toast.success('Reset code sent to your email');
      setDigits(['', '', '', '', '', '']);
      setStep('otp');
      setTimer(30);
      setTimeout(() => refs.current[0]?.focus(), 50);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const onDigit = (i, val) => {
    const clean = val.replace(/\D/g, '');
    if (clean.length > 1) { // pasted the whole code
      const next = clean.slice(0, 6).split('');
      setDigits([...next, ...Array(6 - next.length).fill('')]);
      refs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    const next = [...digits]; next[i] = clean; setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };
  const onKey = (i, e) => { if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus(); };

  const verifyCode = async (e) => {
    e.preventDefault();
    const otp = digits.join('');
    if (otp.length !== 6) return toast.error('Enter the 6-digit code');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/verify-reset-otp', { email, otp });
      setResetToken(res.data.data.reset_token);
      toast.success('Code verified');
      setStep('password');
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { email, token: resetToken, ...form });
      toast.success('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
      if (/expired/i.test(err.message || '')) setStep('email');
    } finally { setLoading(false); }
  };

  const backToLogin = <Link to="/login" className="font-bold text-gold">Back to login</Link>;

  if (step === 'otp') {
    return (
      <AuthShell eyebrow="Step 2 of 3" title="Check your email" accent="for the code."
        subtitle={<>Enter the 6-digit code we sent to <b className="text-[#0F4A2A]">{email}</b>.</>}
        footer={backToLogin}>
        <form onSubmit={verifyCode} className="space-y-6">
          <div className="flex justify-between gap-2">
            {digits.map((d, i) => (
              <input key={i} ref={(el) => (refs.current[i] = el)} inputMode="numeric" autoComplete="one-time-code"
                maxLength={6} value={d} aria-label={`Digit ${i + 1}`}
                onChange={(e) => onDigit(i, e.target.value)} onKeyDown={(e) => onKey(i, e)}
                className="input h-14 w-full !px-0 text-center text-2xl font-bold" />
            ))}
          </div>
          <button disabled={loading} className="btn-gold group w-full">
            {loading ? 'Verifying…' : <>Verify Code <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></>}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-[#3D4A40]/80">
          Didn&apos;t get it?{' '}
          {timer > 0
            ? <span>Resend in {timer}s</span>
            : <button type="button" onClick={sendCode} disabled={loading} className="font-bold text-[#0F4A2A] hover:text-[#B07418]">Resend code</button>}
          {' · '}
          <button type="button" onClick={() => setStep('email')} className="font-bold text-[#0F4A2A] hover:text-[#B07418]">Change email</button>
        </p>
      </AuthShell>
    );
  }

  if (step === 'password') {
    const match = form.password === form.password_confirmation;
    return (
      <AuthShell eyebrow="Step 3 of 3" title="Set a new" accent="password."
        subtitle={<>For <b className="text-[#0F4A2A]">{email}</b></>}
        footer={backToLogin}>
        <form onSubmit={savePassword} className="space-y-4">
          <div>
            <PasswordInput required minLength={6} icon={Lock} autoComplete="new-password" placeholder="New password"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <PasswordStrength value={form.password} />
          </div>
          <div>
            <PasswordInput required icon={Lock} autoComplete="new-password" placeholder="Confirm new password"
              value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
            {form.password_confirmation && (
              <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${match ? 'text-green-600' : 'text-red-500'}`}>
                {match ? <><Check size={13} /> Passwords match</> : <><X size={13} /> Passwords don’t match</>}
              </p>
            )}
          </div>
          <button disabled={loading} className="btn-gold group w-full">
            {loading ? 'Saving…' : <>Update Password <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></>}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="Step 1 of 3" title="Forgot password?" accent="We'll help you."
      subtitle="Enter your account email and we'll send you a 6-digit reset code."
      footer={backToLogin}>
      <form onSubmit={sendCode} className="space-y-4">
        <div className="relative">
          <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0F4A2A]/50" />
          <input type="email" required autoComplete="email" className="input pl-11" placeholder="Email address"
            value={email} onChange={(e) => setEmail(e.target.value.trim())} />
        </div>
        <button disabled={loading} className="btn-gold group w-full">
          {loading ? 'Sending…' : <>Send Reset Code <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
