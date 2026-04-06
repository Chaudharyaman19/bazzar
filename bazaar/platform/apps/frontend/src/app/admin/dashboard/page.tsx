'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Users, ShoppingBag, Package, DollarSign, Store, Loader2, TrendingUp, AlertCircle, RefreshCw, CheckCircle } from 'lucide-react';
import { adminApi, orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') { router.replace('/'); return; }
    Promise.all([
      adminApi.getDashboard(),
      orderApi.getAll({ limit: 8, sort: '-createdAt' }),
    ]).then(([dashRes, ordRes]) => {
      setStats(dashRes.data.data);
      setRecentOrders(ordRes.data.data?.orders || []);
    }).catch(()=>{}).finally(() => setLoading(false));
  }, [user, router]);

  const reload = async () => {
    setLoading(true);
    try {
      const [dashRes, ordRes] = await Promise.all([adminApi.getDashboard(), orderApi.getAll({ limit: 8, sort: '-createdAt' })]);
      setStats(dashRes.data.data); setRecentOrders(ordRes.data.data?.orders || []);
    } catch {} finally { setLoading(false); }
  };

  const STATUS_STYLES: Record<string,string> = {
    PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
    PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
    DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800',
  };

  const STAT_CARDS = [
    { label:'Total Revenue', value: stats ? `₹${Number(stats.totalRevenue||0).toLocaleString()}` : '—', icon:DollarSign, color:'bg-green-50 text-green-600', href:'/admin/analytics' },
    { label:'Total Orders', value: stats ? (stats.totalOrders||0).toLocaleString() : '—', icon:ShoppingBag, color:'bg-blue-50 text-blue-600', href:'/admin/orders' },
    { label:'Today Orders', value: stats ? (stats.ordersToday||0) : '—', icon:TrendingUp, color:'bg-orange-50 text-orange-600', href:'/admin/orders' },
    { label:'Total Users', value: stats ? (stats.totalUsers||0).toLocaleString() : '—', icon:Users, color:'bg-purple-50 text-purple-600', href:'/admin/users' },
    { label:'Active Products', value: stats ? (stats.totalProducts||0).toLocaleString() : '—', icon:Package, color:'bg-teal-50 text-teal-600', href:'/admin/products' },
    { label:'Active Stores', value: stats ? (stats.totalStores||0) : '—', icon:Store, color:'bg-cyan-50 text-cyan-600', href:'/admin/stores' },
    { label:'Pending Stores', value: stats ? (stats.pendingStores||0) : '—', icon:AlertCircle, color:'bg-yellow-50 text-yellow-600', href:'/admin/stores?status=PENDING' },
    { label:'New Users Today', value: stats ? (stats.newUsersToday||0) : '—', icon:Users, color:'bg-pink-50 text-pink-600', href:'/admin/users' },
  ];

  const QUICK_ACTIONS = [
    { href:'/admin/orders', label:'Manage Orders', icon:ShoppingBag, desc:'Update order statuses' },
    { href:'/admin/products', label:'Manage Products', icon:Package, desc:'Toggle, delete products' },
    { href:'/admin/users', label:'Manage Users', icon:Users, desc:'Activate/suspend accounts' },
    { href:'/admin/stores', label:'Manage Stores', icon:Store, desc:'Approve/reject stores' },
    { href:'/admin/coupons', label:'Coupons', icon:TrendingUp, desc:'Create & manage deals' },
    { href:'/admin/analytics', label:'Analytics', icon:TrendingUp, desc:'Revenue & growth charts' },
  ];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.name} · {new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</p>
        </div>
        <button onClick={reload} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg font-medium transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading?'animate-spin':''}`} /> Refresh
        </button>
      </div>

      {/* Pending stores alert */}
      {stats?.pendingStores > 0 && (
        <Link href="/admin/stores?status=PENDING" className="flex items-center gap-3 bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 hover:bg-yellow-100 transition-colors">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
          <p className="text-sm font-semibold text-yellow-800">{stats.pendingStores} store{stats.pendingStores!==1?'s':''} waiting for approval →</p>
        </Link>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {STAT_CARDS.map(({ label, value, icon: Icon, color, href }) => (
          <Link key={label} href={href} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}><Icon className="w-5 h-5" /></div>
            {loading ? <div className="h-7 bg-gray-100 rounded animate-pulse mb-1" /> : <p className="text-2xl font-extrabold text-gray-900">{value}</p>}
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="mb-8">
        <h2 className="text-base font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon, desc }) => (
            <Link key={href} href={href} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-all hover:-translate-y-0.5 flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0"><Icon className="w-5 h-5 text-orange-500" /></div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent orders table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Recent Orders</h2>
          <Link href="/admin/orders" className="text-sm text-orange-500 hover:text-orange-600 font-semibold">View All →</Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-orange-500 animate-spin" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>{['Order #','Customer','Items','Total','Payment','Status','Date'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentOrders.map(o => (
                  <tr key={o._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o._id}`} className="font-mono text-xs font-bold text-orange-600 hover:underline">#{o.orderNumber}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-xs">{o.user?.name||'N/A'}</p>
                      <p className="text-xs text-gray-400">{o.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{o.items?.length}</td>
                    <td className="px-4 py-3 font-bold text-gray-900 text-xs">₹{o.total?.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${o.paymentStatus==='PAID'?'bg-green-100 text-green-700':o.paymentStatus==='PENDING'?'bg-yellow-100 text-yellow-700':'bg-red-100 text-red-700'}`}>{o.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLES[o.status]||'bg-gray-100 text-gray-700'}`}>{o.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(o.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentOrders.length===0 && <div className="text-center py-8 text-gray-400 text-sm">No orders yet</div>}
          </div>
        )}
      </div>
    </div>
  );
}
