'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, ChevronRight, Loader2, Search, ShoppingBag } from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  PENDING:    { bg:'bg-amber-50',   text:'text-amber-700',   border:'border-amber-200',   dot:'bg-amber-400',   label:'Pending' },
  CONFIRMED:  { bg:'bg-blue-50',    text:'text-blue-700',    border:'border-blue-200',    dot:'bg-blue-500',    label:'Confirmed' },
  PROCESSING: { bg:'bg-violet-50',  text:'text-violet-700',  border:'border-violet-200',  dot:'bg-violet-500',  label:'Packing' },
  SHIPPED:    { bg:'bg-brand-50',   text:'text-brand-700',   border:'border-brand-200',   dot:'bg-brand-500',   label:'Shipped' },
  DELIVERED:  { bg:'bg-emerald-50', text:'text-emerald-700', border:'border-emerald-200', dot:'bg-emerald-500', label:'Delivered' },
  CANCELLED:  { bg:'bg-red-50',     text:'text-red-700',     border:'border-red-200',     dot:'bg-red-400',     label:'Cancelled' },
  REFUNDED:   { bg:'bg-surface-100',text:'text-surface-600', border:'border-surface-200', dot:'bg-surface-400', label:'Refunded' },
};

// Mini progress bar for active orders
function MiniProgress({ status }: { status: string }) {
  const steps = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED'];
  const idx = steps.indexOf(status);
  if (idx === -1) return null;
  const pct = idx === 0 ? 5 : Math.round((idx / (steps.length - 1)) * 100);
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <div className="flex-1 bg-surface-100 rounded-full h-1.5 overflow-hidden">
        <div className="h-full bg-emerald-400 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-surface-400 font-medium flex-shrink-0">{pct}%</span>
    </div>
  );
}

export default function OrdersPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login?redirect=/orders'); return; }
    orderApi.getMyOrders({ limit: 100 })
      .then(res => setOrders(res.data.data?.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (!mounted || !user) return null;

  const FILTERS = [
    { key: 'all',       label: 'All Orders' },
    { key: 'PENDING',   label: 'Pending' },
    { key: 'CONFIRMED', label: 'Confirmed' },
    { key: 'SHIPPED',   label: 'Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  const filtered = orders.filter(o => {
    const matchStatus = filter === 'all' || o.status === filter;
    const matchSearch = !search || o.orderNumber?.toLowerCase().includes(search.toLowerCase()) ||
      o.items?.some((i: any) => (i.name || i.product?.name || '').toLowerCase().includes(search.toLowerCase()));
    return matchStatus && matchSearch;
  });

  // Count per status for badges
  const counts: Record<string, number> = { all: orders.length };
  orders.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });

  return (
    <div className="bg-brand-mesh min-h-[calc(100vh-130px)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="page-header mb-6">
          <div>
            <h1 className="page-title flex items-center gap-2">
              <Package className="w-7 h-7 text-brand-500" /> My Orders
            </h1>
            <p className="text-sm text-surface-400 mt-1">{orders.length} order{orders.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link href="/products" className="btn-primary btn-sm">
            + Shop More
          </Link>
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by order number or product name..."
            className="input pl-10 bg-surface-0"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1">
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                filter === f.key
                  ? 'bg-brand-500 text-white shadow-glow-sm'
                  : 'bg-surface-0 border border-surface-200 text-surface-600 hover:border-brand-300 hover:text-brand-600'
              }`}>
              {f.label}
              {counts[f.key] > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  filter === f.key ? 'bg-white/25' : 'bg-surface-100'
                }`}>
                  {counts[f.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
            <p className="text-sm text-surface-400">Loading your orders...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon text-4xl">
              {search ? '🔍' : filter === 'all' ? '🛒' : '📭'}
            </div>
            <h3 className="text-lg font-display font-bold text-surface-700 mb-2">
              {search ? 'No orders found' : filter === 'all' ? 'No orders yet' : `No ${filter.toLowerCase()} orders`}
            </h3>
            <p className="text-sm text-surface-400 mb-6">
              {search ? 'Try a different search term' : 'Start shopping to see your orders here'}
            </p>
            {!search && (
              <Link href="/products" className="btn-primary">Browse Products</Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(order => {
              const cfg      = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
              const isActive = !['DELIVERED','CANCELLED','REFUNDED'].includes(order.status);
              const previewItems = order.items?.slice(0, 3) || [];
              const extraCount   = Math.max(0, (order.items?.length || 0) - 3);

              return (
                <Link key={order._id} href={`/orders/${order._id}`} className="block group">
                  <div className="card hover:shadow-card-hover group-hover:-translate-y-0.5 transition-all duration-300 p-5">

                    {/* Top row */}
                    <div className="flex items-start justify-between mb-4 gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-mono text-sm font-bold text-surface-900">#{order.orderNumber}</p>
                          {isActive && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-brand-600 bg-brand-50 border border-brand-200 px-1.5 py-0.5 rounded-full">
                              <span className="w-1 h-1 rounded-full bg-brand-500 animate-ping inline-block" />
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-surface-400 mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`badge text-xs ${cfg.bg} ${cfg.text} border ${cfg.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1 inline-block ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-surface-300 group-hover:text-brand-500 transition-colors" />
                      </div>
                    </div>

                    {/* Product thumbnails + name */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex -space-x-2">
                        {previewItems.map((item: any, i: number) => (
                          <div key={i} className="w-12 h-12 rounded-xl bg-surface-50 border-2 border-white overflow-hidden flex-shrink-0 shadow-sm">
                            {item.product?.images?.[0]
                              ? <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                              : <ShoppingBag className="w-5 h-5 text-surface-300 m-3.5" />
                            }
                          </div>
                        ))}
                        {extraCount > 0 && (
                          <div className="w-12 h-12 rounded-xl bg-surface-100 border-2 border-white flex items-center justify-center flex-shrink-0 shadow-sm">
                            <span className="text-xs font-bold text-surface-600">+{extraCount}</span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-surface-800 truncate">
                          {order.items?.[0]?.name || order.items?.[0]?.product?.name || 'Order'}
                          {order.items?.length > 1 && (
                            <span className="text-surface-400 font-normal"> +{order.items.length - 1} more</span>
                          )}
                        </p>
                        <p className="text-xs text-surface-400 mt-0.5">
                          {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar for active orders */}
                    {isActive && <MiniProgress status={order.status} />}

                    {/* Footer row */}
                    <div className="flex items-center justify-between pt-3.5 border-t border-surface-100 mt-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-surface-900">₹{order.total?.toLocaleString()}</span>
                        {order.paymentStatus === 'PAID' && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded-md">PAID</span>
                        )}
                        {order.paymentStatus === 'PENDING' && order.paymentMethod === 'COD' && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded-md">COD</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-surface-400">
                        <span>{order.paymentMethod}</span>
                        {order.estimatedDelivery && !['DELIVERED','CANCELLED'].includes(order.status) && (
                          <>
                            <span>·</span>
                            <span className="text-brand-600 font-medium">
                              Est. {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
                            </span>
                          </>
                        )}
                        {order.status === 'DELIVERED' && order.deliveryDate && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-600 font-medium">
                              Delivered {new Date(order.deliveryDate).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
