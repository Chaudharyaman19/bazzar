'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const DEMO_USERS = [
  { role: 'Admin', email: 'admin@bazaar.in', password: 'Admin@123', color: 'bg-violet-100 text-violet-700 hover:bg-violet-200' },
  { role: 'Seller', email: 'techvista@bazaar.in', password: 'Tech@123', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
  { role: 'Customer', email: 'rahul.sharma@gmail.com', password: 'Customer@123', color: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, user } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  useEffect(() => { if (user) router.replace(searchParams.get('redirect') || '/'); }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success(`Welcome back! 👋`);
      router.replace(searchParams.get('redirect') || '/');
    } catch (err: any) { toast.error(err.message); }
  };

  return (
    <div className="min-h-[calc(100vh-130px)] flex bg-brand-mesh">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a0a00, #c2240a, #f95013)' }}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <Link href="/" className="flex items-center gap-2 mb-16">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-display font-bold">bazaar</span>
          </Link>
          <h2 className="font-display text-4xl font-bold leading-tight mb-4">Welcome back to India's marketplace</h2>
          <p className="text-white/70 text-lg mb-10">Sign in to access your orders, wishlist, and more.</p>
          <div className="space-y-4">
            {['10M+ happy shoppers', 'Same-day delivery available', '30-day easy returns'].map(text => (
              <div key={text} className="flex items-center gap-3 text-white/80">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs">✓</div>
                <span className="text-sm font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Link href="/" className="flex items-center gap-2 mb-6 lg:hidden">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-display font-bold text-surface-900">bazaar</span>
            </Link>
            <h1 className="font-display text-3xl font-bold text-surface-900 mb-1">Sign In</h1>
            <p className="text-surface-500 text-sm">Don't have an account? <Link href="/auth/register" className="text-brand-600 font-semibold hover:text-brand-700">Create one free</Link></p>
          </div>

          {/* Demo credentials */}
          <div className="bg-surface-50 border border-surface-200 rounded-2xl p-4 mb-7">
            <p className="text-xs font-bold text-surface-500 uppercase tracking-wider mb-3">Quick Demo Login</p>
            <div className="flex gap-2 flex-wrap">
              {DEMO_USERS.map(u => (
                <button key={u.role} onClick={() => { setEmail(u.email); setPassword(u.password); }}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${u.color}`}>
                  {u.role}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="input-group">
              <label className="label">Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="input input-lg" placeholder="you@example.com" required autoComplete="email" />
            </div>
            <div className="input-group">
              <div className="flex justify-between items-center mb-1.5">
                <label className="label mb-0">Password</label>
                <Link href="#" className="text-xs text-brand-600 hover:text-brand-700 font-semibold">Forgot password?</Link>
              </div>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  className="input input-lg pr-12" placeholder="Your password" required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading}
              className="w-full btn-primary btn-lg justify-center mt-2 shadow-glow hover:shadow-glow-lg"
              style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
              {isLoading ? <><Loader2 className="w-5 h-5 animate-spin" /> Signing in...</> : <>Sign In <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <p className="text-xs text-center text-surface-400 mt-6">
            By continuing, you agree to our <a href="#" className="underline hover:text-surface-600">Terms</a> and <a href="#" className="underline hover:text-surface-600">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  );
}
