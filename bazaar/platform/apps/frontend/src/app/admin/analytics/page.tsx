'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, TrendingUp, ShoppingBag, Users, DollarSign, Package, Store } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  useEffect(() => {
    adminApi.getDashboard().then(res => setStats(res.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div>;

  const revenueByDay: any[] = stats?.revenueByDay || [];
  const maxRevenue = Math.max(...revenueByDay.map((d: any) => d.revenue), 1);
  const ordersByStatus: any[] = stats?.ordersByStatus || [];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {[
          { label: 'Revenue', value: `₹${Number(stats?.totalRevenue||0).toLocaleString()}`, icon: DollarSign, color: 'bg-green-50 text-green-600' },
          { label: 'Orders', value: (stats?.totalOrders||0).toLocaleString(), icon: ShoppingBag, color: 'bg-blue-50 text-blue-600' },
          { label: 'Today Orders', value: stats?.ordersToday||0, icon: TrendingUp, color: 'bg-orange-50 text-orange-600' },
          { label: 'Users', value: (stats?.totalUsers||0).toLocaleString(), icon: Users, color: 'bg-purple-50 text-purple-600' },
          { label: 'Stores', value: stats?.totalStores||0, icon: Store, color: 'bg-teal-50 text-teal-600' },
          { label: 'Pending Stores', value: stats?.pendingStores||0, icon: Package, color: 'bg-yellow-50 text-yellow-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center mb-3`}><Icon className="w-4 h-4" /></div>
            <p className="text-xl font-extrabold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-bold text-gray-900 mb-5">Revenue (Last 30 Days)</h2>
          {revenueByDay.length > 0 ? (
            <div className="flex items-end gap-1 h-40">
              {revenueByDay.slice(-20).map((d: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-orange-400 hover:bg-orange-500 transition-colors rounded-t cursor-pointer relative group"
                    style={{ height: `${Math.max(4, (d.revenue / maxRevenue) * 100)}%` }}
                    title={`${d._id}: ₹${d.revenue?.toLocaleString()}`}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      ₹{d.revenue?.toLocaleString()}
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 rotate-0" style={{fontSize:'8px'}}>{d._id?.slice(5)}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No data yet</div>
          )}
        </div>

        {/* Orders by status */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-bold text-gray-900 mb-5">Orders by Status</h2>
          <div className="space-y-3">
            {ordersByStatus.map((s: any) => {
              const total = ordersByStatus.reduce((acc: number, x: any) => acc + x.count, 0);
              const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
              const colors: Record<string,string> = { DELIVERED:'bg-green-500', PENDING:'bg-yellow-500', CONFIRMED:'bg-blue-500', PROCESSING:'bg-indigo-500', SHIPPED:'bg-orange-500', CANCELLED:'bg-red-500', REFUNDED:'bg-gray-400' };
              return (
                <div key={s._id}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">{s._id}</span>
                    <span className="text-sm font-bold text-gray-900">{s.count} <span className="text-gray-400 font-normal text-xs">({pct}%)</span></span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className={`h-2 rounded-full ${colors[s._id]||'bg-gray-400'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {ordersByStatus.length===0 && <p className="text-gray-400 text-sm text-center py-4">No order data yet</p>}
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 lg:col-span-2">
          <h2 className="font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {(stats?.recentActivity||[]).map((log: any, i: number) => (
              <div key={i} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${log.level==='success'?'bg-green-500':log.level==='warning'?'bg-yellow-500':log.level==='error'?'bg-red-500':'bg-blue-500'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">{log.description}</p>
                  <p className="text-xs text-gray-400">{log.user?.name||'System'} · {new Date(log.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</p>
                </div>
                <span className={`text-xs font-mono px-2 py-0.5 rounded flex-shrink-0 ${log.level==='success'?'bg-green-100 text-green-700':log.level==='warning'?'bg-yellow-100 text-yellow-700':log.level==='error'?'bg-red-100 text-red-700':'bg-blue-100 text-blue-700'}`}>{log.action}</span>
              </div>
            ))}
            {(!stats?.recentActivity||stats.recentActivity.length===0) && <p className="text-gray-400 text-sm text-center py-4">No activity yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
