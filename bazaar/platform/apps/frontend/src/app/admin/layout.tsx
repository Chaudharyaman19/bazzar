'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Users, ShoppingBag, Package,
  Store, Tag, BarChart2, LogOut,
  ChevronLeft, ChevronRight, Menu, Sparkles, Bell
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { notificationApi } from '@/lib/api';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/orders',    label: 'Orders',     icon: ShoppingBag },
  { href: '/admin/products',  label: 'Products',   icon: Package },
  { href: '/admin/users',     label: 'Users',      icon: Users },
  { href: '/admin/stores',    label: 'Stores',     icon: Store },
  { href: '/admin/coupons',   label: 'Coupons',    icon: Tag },
  { href: '/admin/analytics', label: 'Analytics',  icon: BarChart2 },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
    notificationApi.getUnreadCount().then(r => setUnread(r.data.data?.count || 0)).catch(() => {});
  }, [user]);

  const handleLogout = () => { logout(); router.push('/'); };

  const currentPage = NAV.find(n => pathname.startsWith(n.href))?.label || 'Admin';

  const SidebarContent = ({ mobile = false }) => (
    <div className={`flex flex-col h-full bg-surface-900 ${mobile ? 'w-64' : collapsed ? 'w-16' : 'w-60'} transition-all duration-200`}>
      {/* Logo */}
      <div className={`flex items-center gap-2.5 h-16 border-b border-surface-800 ${collapsed && !mobile ? 'justify-center px-3' : 'px-5'}`}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        {(!collapsed || mobile) && (
          <div className="flex-1 min-w-0">
            <p className="text-white font-display font-bold text-base leading-tight">bazaar</p>
            <p className="text-brand-400 text-xs font-semibold uppercase tracking-wider">Admin</p>
          </div>
        )}
        {!mobile && (
          <button onClick={() => setCollapsed(v => !v)} className="flex-shrink-0 p-1.5 text-surface-500 hover:text-surface-300 rounded-lg hover:bg-surface-800 transition-colors ml-auto">
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto px-2">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (pathname.startsWith(href + '/') && href !== '/admin');
          return (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/20'
                  : 'text-surface-400 hover:bg-surface-800 hover:text-surface-200'
              } ${collapsed && !mobile ? 'justify-center' : ''}`}
              title={collapsed && !mobile ? label : undefined}>
              <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-brand-400' : ''}`} />
              {(!collapsed || mobile) && label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className={`border-t border-surface-800 p-3 ${collapsed && !mobile ? '' : ''}`}>
        {(!collapsed || mobile) && (
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-surface-200 truncate">{user?.name}</p>
              <p className="text-xs text-surface-500 truncate">{user?.role}</p>
            </div>
          </div>
        )}
        <button onClick={handleLogout}
          className={`flex items-center gap-2.5 text-surface-500 hover:text-red-400 hover:bg-surface-800 transition-all rounded-xl px-3 py-2 text-xs font-medium w-full ${collapsed && !mobile ? 'justify-center' : ''}`}>
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(!collapsed || mobile) && 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-shrink-0 shadow-float z-10">
        <SidebarContent />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10"><SidebarContent mobile /></div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <div className="h-16 bg-surface-0 border-b border-surface-200/60 flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="md:hidden btn-icon btn-ghost">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-surface-900">{currentPage}</h1>
              <p className="text-xs text-surface-400 hidden sm:block">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/notifications" className="relative btn-icon btn-ghost">
              <Bell className="w-5 h-5" />
              {unread > 0 && <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-brand-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">{unread}</span>}
            </Link>
            <Link href="/" className="btn-secondary btn-sm">← Back to Store</Link>
          </div>
        </div>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
