'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Sparkles, ArrowRight, Store, ShoppingBag } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register, isLoading, user } = useAuthStore();
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    role: searchParams.get('role') === 'SELLER' ? 'SELLER' : 'CUSTOMER',
  });
  const [showPass, setShowPass] = useState(false);

  useEffect(() => { if (user) router.replace('/'); }, [user]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be 6+ characters'); return; }
    try {
      await register(form);
      toast.success('Welcome to Bazaar! 🎉');
      router.replace('/');
    } catch (err: any) { toast.error(err.message); }
  };

  return (
    <div className="min-h-[calc(100vh-130px)] flex items-center justify-center bg-brand-mesh py-10 px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-5">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-glow"
              style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-display font-bold text-surface-900">bazaar</span>
          </Link>
          <h1 className="font-display text-3xl font-bold text-surface-900 mb-1">Create your account</h1>
          <p className="text-surface-500 text-sm">Join 10M+ shoppers on India's favourite marketplace</p>
        </div>

        <div className="card p-8 shadow-float">
          {/* Account type selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              { value: 'CUSTOMER', label: 'Shop', desc: 'Buy products', icon: ShoppingBag, color: 'border-brand-500 bg-brand-50' },
              { value: 'SELLER', label: 'Sell', desc: 'List & sell products', icon: Store, color: 'border-blue-500 bg-blue-50' },
            ].map(({ value, label, desc, icon: Icon, color }) => (
              <label key={value} className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${form.role === value ? color : 'border-surface-200 hover:border-surface-300 bg-surface-50'}`}>
                <input type="radio" name="role" value={value} checked={form.role === value} onChange={set('role')} className="sr-only" />
                <Icon className={`w-5 h-5 flex-shrink-0 ${form.role === value ? 'text-brand-600' : 'text-surface-400'}`} />
                <div>
                  <p className={`text-sm font-bold ${form.role === value ? 'text-surface-900' : 'text-surface-600'}`}>{label}</p>
                  <p className="text-xs text-surface-400">{desc}</p>
                </div>
              </label>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 input-group">
                <label className="label">Full Name</label>
                <input value={form.name} onChange={set('name')} className="input" placeholder="John Doe" required autoComplete="name" />
              </div>
              <div className="col-span-2 input-group">
                <label className="label">Email Address</label>
                <input type="email" value={form.email} onChange={set('email')} className="input" placeholder="you@example.com" required autoComplete="email" />
              </div>
              <div className="input-group">
                <label className="label">Phone</label>
                <input type="tel" value={form.phone} onChange={set('phone')} className="input" placeholder="+91 98765 43210" autoComplete="tel" />
              </div>
              <div className="input-group">
                <label className="label">Password</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={form.password} onChange={set('password')}
                    className="input pr-10" placeholder="Min 6 chars" required minLength={6} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {form.role === 'SELLER' && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
                🏪 Your seller account will be reviewed within 24 hours. You can add products immediately.
              </div>
            )}

            <button type="submit" disabled={isLoading}
              className="w-full btn-primary btn-lg justify-center shadow-glow hover:shadow-glow-lg"
              style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
              {isLoading ? <><Loader2 className="w-5 h-5 animate-spin" /> Creating account...</> : <>Create Account <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <p className="text-center text-sm text-surface-500 mt-5">
            Already have an account? <Link href="/auth/login" className="text-brand-600 font-bold hover:text-brand-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
