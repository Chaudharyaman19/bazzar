'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { initialize, user } = useAuthStore();
  const { fetchCart } = useCartStore();
  const { fetchWishlist } = useWishlistStore();

  const isAdminPage = pathname?.startsWith('/admin');
  const isAuthPage = pathname?.startsWith('/auth');

  useEffect(() => { initialize(); }, [initialize]);

  useEffect(() => {
    if (user) { fetchCart(); fetchWishlist(); }
  }, [user, fetchCart, fetchWishlist]);

  const toastOptions = {
    duration: 3000,
    style: { background: '#282824', color: '#fafaf9', borderRadius: '12px', fontSize: '13px', fontWeight: '500', padding: '10px 14px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' },
    success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
    error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
  };

  if (isAdminPage) {
    return (
      <>
        {children}
        <Toaster position="top-right" toastOptions={toastOptions} />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-64px)] bg-brand-mesh">
        {children}
      </main>
      {!isAuthPage && <Footer />}
      <CartDrawer />
      <Toaster position="top-right" toastOptions={toastOptions} />
    </>
  );
}
