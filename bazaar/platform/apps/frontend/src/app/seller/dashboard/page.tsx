'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package, ShoppingBag, DollarSign, Star, TrendingUp, Plus, Loader2, CheckCircle, Clock, RefreshCw } from 'lucide-react';
import { analyticsApi, productApi, orderApi, storeApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const NEXT_STATUS: Record<string,string[]> = {
  CONFIRMED:['PROCESSING'], PROCESSING:['SHIPPED'], SHIPPED:['DELIVERED'],
  PENDING:[], DELIVERED:[], CANCELLED:[],
};
const STATUS_STYLES: Record<string,string> = {
  PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
  PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
  DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800',
};

export default function SellerDashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string|null>(null);

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'SELLER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') { router.replace('/'); return; }
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes, oRes, stRes] = await Promise.all([
        analyticsApi.getSellerAnalytics().catch(()=>({data:{data:{}}})),
        productApi.getSellerProducts({ limit: 5, sort: '-createdAt' }).catch(()=>({data:{data:{}}})),
        orderApi.getSellerOrders({ limit: 8, sort: '-createdAt' }).catch(()=>({data:{data:{}}})),
        storeApi.getMyStore().catch(()=>({data:{data:null}})),
      ]);
      setStats(sRes.data.data);
      setProducts(pRes.data.data?.products || []);
      setOrders(oRes.data.data?.orders || []);
      setStore(stRes.data.data);
    } catch {}
    setLoading(false);
  };

  
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setUpdating(orderId);
    try {
      const { orderApi } = await import('@/lib/api');
      await orderApi.updateStatus(orderId, newStatus);
      setOrders(prev => prev.map(o => o._id===orderId ? {...o, status: newStatus} : o));
    } catch {}
    setUpdating(null);
  };

  const STAT_CARDS = [
    { label:'Total Revenue', value: stats?.totalRevenue ? `₹${stats.totalRevenue.toLocaleString()}` : '₹0', icon:DollarSign, color:'bg-green-50 text-green-600' },
    { label:'Total Orders', value: stats?.totalOrders||0, icon:ShoppingBag, color:'bg-blue-50 text-blue-600' },
    { label:'Total Products', value: stats?.totalProducts||products.length, icon:Package, color:'bg-orange-50 text-orange-600' },
    { label:'Store Rating', value: store?.rating?.toFixed(1)||'0.0', icon:Star, color:'bg-yellow-50 text-yellow-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Seller Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{store?.name||user?.name}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={loadData} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2.5 rounded-lg font-medium transition-colors"><RefreshCw className={`w-4 h-4 ${loading?'animate-spin':''}`} /></button>
          <Link href="/seller/orders" className="flex items-center gap-2 text-sm font-semibold border border-gray-200 bg-white hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors"><ShoppingBag className="w-4 h-4" /> My Orders</Link>
          <Link href="/seller/products" className="flex items-center gap-2 text-sm font-semibold border border-gray-200 bg-white hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors"><Package className="w-4 h-4" /> Products</Link>
          <Link href="/seller/products/new" className="flex items-center gap-2 text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl transition-colors"><Plus className="w-4 h-4" /> Add Product</Link>
        </div>
      </div>

      {/* Store pending alert */}
      {store && store.status !== 'APPROVED' && (
        <div className={`mb-6 p-4 rounded-xl border ${store.status==='PENDING'?'bg-yellow-50 border-yellow-200 text-yellow-800':'bg-red-50 border-red-200 text-red-800'}`}>
          <p className="text-sm font-semibold">
            {store.status==='PENDING'?'⏳ Your store is pending admin approval. Products won\'t be visible to customers until approved.':`❌ Store status: ${store.status}. Please contact support.`}
          </p>
        </div>
      )}

      {loading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {STAT_CARDS.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}><Icon className="w-5 h-5" /></div>
                <p className="text-2xl font-extrabold text-gray-900">{value}</p>
                <p className="text-sm text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent orders with quick update */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 flex items-center gap-2"><ShoppingBag className="w-4 h-4 text-orange-500" /> Recent Orders</h2>
                <Link href="/seller/orders" className="text-sm text-orange-500 hover:text-orange-600 font-semibold">View All →</Link>
              </div>
              <div className="divide-y divide-gray-50">
                {orders.length===0 ? (
                  <div className="p-8 text-center text-gray-400 text-sm">No orders yet</div>
                ) : orders.map(o => (
                  <div key={o._id} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <Link href={`/seller/orders/${o._id}`} className="font-mono text-xs font-bold text-orange-600 hover:underline">#{o.orderNumber}</Link>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_STYLES[o.status]||'bg-gray-100 text-gray-600'}`}>{o.status}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        {o.user?.name} · {o.items?.length} item{o.items?.length!==1?'s':''} · <span className="font-bold text-gray-900">₹{o.total?.toLocaleString()}</span>
                      </div>
                      <div className="flex gap-1">
                        {NEXT_STATUS[o.status]?.map(next => (
                          <button key={next} onClick={async ()=>{
                            setUpdating(o._id);
                            try { const { orderApi } = await import('@/lib/api'); await orderApi.updateStatus(o._id, next); setOrders(prev=>prev.map(x=>x._id===o._id?{...x,status:next}:x)); } catch {}
                            setUpdating(null);
                          }}
                          disabled={updating===o._id}
                          className="text-xs font-bold px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50">
                            {updating===o._id?'…':`→ ${next}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent products */}
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 flex items-center gap-2"><Package className="w-4 h-4 text-orange-500" /> My Products</h2>
                <Link href="/seller/products" className="text-sm text-orange-500 hover:text-orange-600 font-semibold">View All →</Link>
              </div>
              <div className="divide-y divide-gray-50">
                {products.length===0 ? (
                  <div className="p-8 text-center text-gray-400 text-sm">No products yet. <Link href="/seller/products/new" className="text-orange-500 hover:underline">Add your first →</Link></div>
                ) : products.map(p => (
                  <div key={p._id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50">
                    <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                      {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{p.name}</p>
                      <p className="text-xs text-gray-500">₹{p.price?.toLocaleString()} · Stock: {p.stock}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.status==='ACTIVE'?'bg-green-100 text-green-700':p.status==='INACTIVE'?'bg-red-100 text-red-600':'bg-yellow-100 text-yellow-700'}`}>{p.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Store info */}
          {store && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 mt-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900">Store Profile</h2>
                <Link href="/seller/store" className="text-sm text-orange-500 hover:text-orange-600 font-semibold">Edit Store →</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                {[
                  { label:'Store Name', value:store.name },
                  { label:'Status', value:store.status, badge:true },
                  { label:'Commission', value:`${store.commissionRate||10}%` },
                  { label:'Total Sales', value:(store.totalSales||0).toLocaleString() },
                  { label:'Rating', value:`${store.rating?.toFixed(1)||'0.0'} ⭐ (${store.totalReviews||0})` },
                ].map(({label,value,badge})=>(
                  <div key={label}>
                    <p className="text-gray-500 text-xs mb-1">{label}</p>
                    {badge ? (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${store.status==='APPROVED'?'bg-green-100 text-green-700':store.status==='PENDING'?'bg-yellow-100 text-yellow-700':'bg-red-100 text-red-600'}`}>{value}</span>
                    ) : (
                      <p className="font-semibold text-gray-900">{value}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
