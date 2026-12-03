import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, X, User, Mail, Phone, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthShell from './AuthShell';
import PasswordInput from '../../components/PasswordInput';
import PasswordStrength from '../../components/PasswordStrength';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', password_confirmation: '',
  });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Check your email for the OTP.');
      navigate('/verify-otp', { state: { email: form.email } });
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  return (
    <AuthShell eyebrow="Join us" title="Create account" accent="for honest oils."
      subtitle="Join Mahesh Organics for fresh batches and exclusive offers."
      footer={<>Already have an account? <Link to="/login" className="font-bold text-gold">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field icon={User}>
          <input required autoComplete="name" className="input pl-11" placeholder="Full name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field icon={Mail}>
          <input type="email" required autoComplete="email" className="input pl-11" placeholder="Email address" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field icon={Phone}>
          <input type="tel" required autoComplete="tel" inputMode="numeric" maxLength={10}
            pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit mobile number"
            className="input pl-11" placeholder="Mobile number" value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
        </Field>
        <div>
          <PasswordInput required icon={Lock} autoComplete="new-password" placeholder="Password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <PasswordStrength value={form.password} />
        </div>
        <div>
          <PasswordInput required icon={Lock} autoComplete="new-password" placeholder="Confirm password" value={form.password_confirmation}
            onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
          {form.password_confirmation && (
            <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${form.password === form.password_confirmation ? 'text-green-600' : 'text-red-500'}`}>
              {form.password === form.password_confirmation
                ? <><Check size={13} /> Passwords match</>
                : <><X size={13} /> Passwords don’t match</>}
            </p>
          )}
        </div>
        <button disabled={loading} className="btn-gold group w-full">
          {loading ? 'Creating…' : <>Create Account <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></>}
        </button>
      </form>
    </AuthShell>
  );
}

function Field({ icon: Icon, children }) {
  return (
    <div className="relative">
      <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-[#0F4A2A]/50" />
      {children}
    </div>
  );
}
