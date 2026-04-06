'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, Loader2, Package, MapPin, CreditCard,
  Truck, CheckCircle, Clock, XCircle, RefreshCw,
  Star, Copy, ExternalLink, AlertCircle, Gift,
  Boxes, ShieldCheck, RotateCcw, MessageSquare
} from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

// ─── Constants ──────────────────────────────────────────────────────────────
const STATUS_FLOW = [
  { key: 'PENDING',    label: 'Order Placed',   icon: Package,      desc: 'We\'ve received your order' },
  { key: 'CONFIRMED',  label: 'Confirmed',       icon: CheckCircle,  desc: 'Seller confirmed your order' },
  { key: 'PROCESSING', label: 'Packing',         icon: Boxes,        desc: 'Your items are being packed' },
  { key: 'SHIPPED',    label: 'Shipped',          icon: Truck,        desc: 'Out for delivery' },
  { key: 'DELIVERED',  label: 'Delivered',        icon: Gift,         desc: 'Order delivered!' },
];

const STATUS_CONFIG: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  PENDING:    { bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-400' },
  CONFIRMED:  { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500' },
  PROCESSING: { bg: 'bg-violet-50',  text: 'text-violet-700', border: 'border-violet-200', dot: 'bg-violet-500' },
  SHIPPED:    { bg: 'bg-brand-50',   text: 'text-brand-700',  border: 'border-brand-200',  dot: 'bg-brand-500' },
  DELIVERED:  { bg: 'bg-emerald-50', text: 'text-emerald-700',border: 'border-emerald-200',dot: 'bg-emerald-500' },
  CANCELLED:  { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500' },
  REFUNDED:   { bg: 'bg-surface-100',text: 'text-surface-600',border: 'border-surface-200',dot: 'bg-surface-400' },
};

const STATUS_HEADLINE: Record<string, { title: string; subtitle: string; emoji: string }> = {
  PENDING:    { title: 'Order Placed!',          subtitle: 'Waiting for seller confirmation.',           emoji: '📋' },
  CONFIRMED:  { title: 'Order Confirmed!',        subtitle: 'Your order is accepted and being prepared.', emoji: '✅' },
  PROCESSING: { title: 'Packing Your Order',      subtitle: 'Items are being carefully packed.',          emoji: '📦' },
  SHIPPED:    { title: 'On the Way!',             subtitle: 'Your package is headed to you.',             emoji: '🚚' },
  DELIVERED:  { title: 'Delivered!',              subtitle: 'Hope you love your purchase!',               emoji: '🎉' },
  CANCELLED:  { title: 'Order Cancelled',         subtitle: 'This order has been cancelled.',             emoji: '❌' },
  REFUNDED:   { title: 'Refund Processed',        subtitle: 'Your refund is on the way.',                emoji: '💸' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatDate(date: string | Date, opts?: Intl.DateTimeFormatOptions) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', opts || {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function formatDateTime(date: string | Date) {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

function copyToClipboard(text: string, label: string) {
  navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied!`));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Animated progress stepper */
function OrderProgressStepper({ status }: { status: string }) {
  const currentIdx = STATUS_FLOW.findIndex(s => s.key === status);
  if (currentIdx === -1) return null; // CANCELLED / REFUNDED handled separately

  return (
    <div className="card p-6 mb-5 overflow-hidden">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display font-bold text-surface-900">Order Progress</h2>
        {status === 'SHIPPED' && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-full animate-pulse-dot">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-ping inline-block" />
            Live Tracking
          </span>
        )}
      </div>

      {/* Desktop stepper */}
      <div className="hidden sm:block relative">
        {/* Background line */}
        <div className="absolute top-6 left-6 right-6 h-0.5 bg-surface-100" />
        {/* Progress line */}
        <div
          className="absolute top-6 left-6 h-0.5 bg-emerald-500 transition-all duration-700 ease-out"
          style={{ width: currentIdx === 0 ? '0%' : `${(currentIdx / (STATUS_FLOW.length - 1)) * (100 - (12 / STATUS_FLOW.length))}%` }}
        />

        <div className="relative flex justify-between">
          {STATUS_FLOW.map((step, i) => {
            const done    = i < currentIdx;
            const active  = i === currentIdx;
            const future  = i > currentIdx;
            const Icon    = step.icon;

            return (
              <div key={step.key} className="flex flex-col items-center gap-2 flex-1">
                {/* Circle */}
                <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 z-10 transition-all duration-500 ${
                  done   ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm' :
                  active ? 'bg-brand-500 border-brand-500 text-white shadow-glow-sm' :
                           'bg-white border-surface-200 text-surface-300'
                }`}>
                  {done
                    ? <CheckCircle className="w-5 h-5" />
                    : <Icon className={`w-5 h-5 ${active ? 'animate-bounce-soft' : ''}`} />
                  }
                </div>

                {/* Label */}
                <div className="text-center">
                  <p className={`text-xs font-bold leading-tight ${done || active ? 'text-surface-900' : 'text-surface-400'}`}>
                    {step.label}
                  </p>
                  <p className={`text-[10px] mt-0.5 ${done || active ? 'text-surface-500' : 'text-surface-300'}`}>
                    {active ? step.desc : done ? '✓ Done' : 'Upcoming'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile stepper (vertical) */}
      <div className="sm:hidden space-y-0">
        {STATUS_FLOW.map((step, i) => {
          const done   = i < currentIdx;
          const active = i === currentIdx;
          const last   = i === STATUS_FLOW.length - 1;
          const Icon   = step.icon;

          return (
            <div key={step.key} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 flex-shrink-0 z-10 ${
                  done   ? 'bg-emerald-500 border-emerald-500 text-white' :
                  active ? 'bg-brand-500 border-brand-500 text-white' :
                           'bg-white border-surface-200 text-surface-300'
                }`}>
                  {done ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                {!last && <div className={`w-0.5 h-8 mt-1 ${done ? 'bg-emerald-300' : 'bg-surface-100'}`} />}
              </div>
              <div className={`pb-6 flex-1 ${last ? 'pb-0' : ''}`}>
                <p className={`text-sm font-bold ${done || active ? 'text-surface-900' : 'text-surface-400'}`}>{step.label}</p>
                <p className={`text-xs mt-0.5 ${done || active ? 'text-surface-500' : 'text-surface-300'}`}>
                  {active ? step.desc : done ? 'Completed' : 'Upcoming'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Tracking updates timeline */
function TrackingTimeline({ order }: { order: any }) {
  const updates: any[] = order.trackingDetails?.updates || [];

  // Build a synthetic timeline from order status + tracking updates
  const timeline: { time: string; title: string; location?: string; desc: string; done: boolean }[] = [];

  // Add real tracking updates
  updates.forEach(u => {
    timeline.push({
      time:     u.timestamp,
      title:    u.status,
      location: u.location,
      desc:     u.description || u.status,
      done:     true,
    });
  });

  // Add status-based milestones if no tracking updates exist
  if (updates.length === 0) {
    const milestones = [
      { status: 'PENDING',    time: order.createdAt,   title: 'Order Placed',    desc: 'Order successfully placed on Bazaar' },
      { status: 'CONFIRMED',  time: order.updatedAt,   title: 'Order Confirmed', desc: 'Seller accepted your order' },
      { status: 'PROCESSING', time: order.updatedAt,   title: 'Order Packed',    desc: 'Items packed and ready to ship' },
      { status: 'SHIPPED',    time: order.updatedAt,   title: 'Order Shipped',   desc: `Dispatched via ${order.trackingDetails?.provider || 'courier'}` },
      { status: 'DELIVERED',  time: order.deliveryDate,title: 'Delivered',       desc: 'Package delivered successfully' },
    ];

    const statusOrder = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED'];
    const currentIdx  = statusOrder.indexOf(order.status);
    milestones.forEach((m, i) => {
      if (i <= currentIdx) {
        timeline.push({ time: m.time, title: m.title, desc: m.desc, done: true });
      }
    });
  }

  // Sort descending (newest first)
  timeline.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  if (timeline.length === 0) return null;

  return (
    <div className="card p-5 mb-5">
      <h2 className="font-display font-bold text-surface-900 mb-5 flex items-center gap-2">
        <Clock className="w-4 h-4 text-brand-500" /> Tracking Timeline
      </h2>
      <div className="space-y-0">
        {timeline.map((t, i) => (
          <div key={i} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-1 ${t.done ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-surface-200'}`} />
              {i < timeline.length - 1 && <div className="w-0.5 flex-1 bg-surface-100 mt-1 mb-1 min-h-[24px]" />}
            </div>
            <div className={`pb-5 flex-1 ${i === timeline.length - 1 ? 'pb-0' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-surface-900">{t.title}</p>
                  {t.location && <p className="text-xs text-brand-600 font-medium mt-0.5">📍 {t.location}</p>}
                  <p className="text-xs text-surface-500 mt-0.5">{t.desc}</p>
                </div>
                <p className="text-xs text-surface-400 flex-shrink-0 mt-0.5">{formatDateTime(t.time)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function OrderDetailPage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  const { user } = useAuthStore();

  const [order,      setOrder]      = useState<any>(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [mounted,    setMounted]    = useState(false);

  const fetchOrder = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const res = await orderApi.getById(id);
      setOrder(res.data.data);
    } catch {
      toast.error('Could not load order details');
      if (!silent) router.push('/orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, router]);

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login'); return; }
    fetchOrder();
  }, [user]);

  // Auto-refresh every 60s when order is SHIPPED
  useEffect(() => {
    if (!order || order.status !== 'SHIPPED') return;
    const interval = setInterval(() => fetchOrder(true), 60_000);
    return () => clearInterval(interval);
  }, [order?.status, fetchOrder]);

  if (!mounted)  return null;
  if (loading)   return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      <p className="text-sm text-surface-400 font-medium">Loading order details...</p>
    </div>
  );
  if (!order)    return null;

  const canCancel   = ['PENDING', 'CONFIRMED'].includes(order.status);
  const isCancelled = order.status === 'CANCELLED';
  const isDelivered = order.status === 'DELIVERED';
  const headline    = STATUS_HEADLINE[order.status] || { title: order.status, subtitle: '', emoji: '📋' };
  const statusCfg   = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this order? This cannot be undone.')) return;
    setCancelling(true);
    try {
      await orderApi.cancel(order._id, 'Customer requested cancellation');
      toast.success('Order cancelled. Refund will be processed within 3-5 business days.');
      setOrder((o: any) => ({ ...o, status: 'CANCELLED', cancellationReason: 'Customer requested cancellation', cancelledAt: new Date().toISOString() }));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not cancel order. Please try again.');
    }
    setCancelling(false);
  };

  return (
    <div className="bg-brand-mesh min-h-[calc(100vh-130px)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        {/* ─── Header ────────────────────────────────────────── */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/orders" className="btn-icon btn-ghost">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl font-bold text-surface-900">
                Order #{order.orderNumber}
              </h1>
              <button onClick={() => copyToClipboard(order.orderNumber, 'Order number')}
                className="text-surface-400 hover:text-brand-500 transition-colors">
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-surface-400 mt-0.5">
              Placed on {formatDate(order.createdAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>

          {/* Status badge + Refresh */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`badge text-xs font-bold px-3 py-1 ${statusCfg.bg} ${statusCfg.text} border ${statusCfg.border}`}>
              <span className={`w-1.5 h-1.5 rounded-full inline-block mr-1.5 ${statusCfg.dot}`} />
              {order.status}
            </span>
            <button onClick={() => fetchOrder(true)} disabled={refreshing}
              className="btn-icon btn-ghost" title="Refresh order status">
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* ─── Status headline banner ─────────────────────────── */}
        <div className={`rounded-2xl border p-5 mb-6 flex items-center gap-4 ${statusCfg.bg} ${statusCfg.border}`}>
          <span className="text-4xl flex-shrink-0">{headline.emoji}</span>
          <div className="flex-1">
            <h2 className={`font-display text-lg font-bold ${statusCfg.text}`}>{headline.title}</h2>
            <p className={`text-sm mt-0.5 opacity-80 ${statusCfg.text}`}>{headline.subtitle}</p>
            {order.estimatedDelivery && !isDelivered && !isCancelled && (
              <p className={`text-xs font-semibold mt-1.5 ${statusCfg.text}`}>
                📅 Estimated delivery: {formatDate(order.estimatedDelivery, { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            )}
            {isDelivered && order.deliveryDate && (
              <p className={`text-xs font-semibold mt-1.5 ${statusCfg.text}`}>
                ✅ Delivered on {formatDate(order.deliveryDate, { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            )}
            {isCancelled && order.cancellationReason && (
              <p className={`text-xs mt-1.5 ${statusCfg.text} opacity-70`}>
                Reason: {order.cancellationReason}
              </p>
            )}
          </div>
        </div>

        {/* ─── Progress stepper (only for active orders) ──────── */}
        {!isCancelled && <OrderProgressStepper status={order.status} />}

        {/* ─── Tracking number card ────────────────────────────── */}
        {order.trackingDetails?.trackingNumber && (
          <div className="card p-5 mb-5 border-l-4 border-brand-500">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-50 rounded-xl flex items-center justify-center">
                  <Truck className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <p className="text-xs text-surface-500 font-medium">
                    {order.trackingDetails.provider || 'Courier'} · Tracking Number
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-bold text-surface-900 text-base">{order.trackingDetails.trackingNumber}</p>
                    <button onClick={() => copyToClipboard(order.trackingDetails.trackingNumber!, 'Tracking number')}
                      className="text-surface-400 hover:text-brand-500 transition-colors">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              {order.trackingDetails.trackingUrl && (
                <a href={order.trackingDetails.trackingUrl} target="_blank" rel="noopener noreferrer"
                  className="btn-primary btn-sm flex items-center gap-1.5">
                  Track Live <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* ─── Tracking timeline ───────────────────────────────── */}
        <TrackingTimeline order={order} />

        {/* ─── Main content grid ───────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Left: Items + Address */}
          <div className="lg:col-span-2 space-y-5">

            {/* Items ordered */}
            <div className="card p-5">
              <h3 className="font-display font-bold text-surface-900 mb-4 flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-500" />
                Items Ordered ({order.items?.length})
              </h3>
              <div className="divide-y divide-surface-100">
                {order.items?.map((item: any, i: number) => {
                  const price     = item.price || 0;
                  const lineTotal = price * item.quantity;
                  const imgSrc    = item.product?.images?.[0];
                  const productSlug = item.product?.slug || item.product?._id || '';
                  const itemStatus  = item.status || order.status;
                  const itemCfg     = STATUS_CONFIG[itemStatus] || STATUS_CONFIG.PENDING;

                  return (
                    <div key={i} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                      {/* Image */}
                      <div className="w-18 h-18 flex-shrink-0 rounded-xl bg-surface-50 overflow-hidden border border-surface-200/60"
                        style={{ width: 72, height: 72 }}>
                        {imgSrc
                          ? <img src={imgSrc} alt={item.name} className="w-full h-full object-cover" />
                          : <Package className="w-8 h-8 text-surface-300 m-auto mt-4" />
                        }
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <Link href={`/product/${productSlug}`}
                          className="text-sm font-semibold text-surface-800 hover:text-brand-600 transition-colors line-clamp-2">
                          {item.name || item.product?.name || 'Product'}
                        </Link>
                        {item.selectedVariant && (
                          <span className="mt-1 inline-block text-xs bg-surface-100 text-surface-600 px-2 py-0.5 rounded-lg font-medium">
                            {item.selectedVariant}
                          </span>
                        )}
                        {item.sku && item.sku !== '' && (
                          <p className="text-xs text-surface-400 mt-0.5">SKU: {item.sku}</p>
                        )}

                        <div className="flex items-center justify-between mt-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-surface-500">₹{price.toLocaleString()} × {item.quantity}</span>
                            <span className={`badge text-[10px] px-1.5 py-0.5 ${itemCfg.bg} ${itemCfg.text} border ${itemCfg.border}`}>
                              {itemStatus}
                            </span>
                          </div>
                          <span className="font-bold text-surface-900 text-sm">₹{lineTotal.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Delivery address */}
            <div className="card p-5">
              <h3 className="font-display font-bold text-surface-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-500" /> Delivery Address
              </h3>
              {order.shippingAddress ? (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4 text-brand-500" />
                  </div>
                  <div className="text-sm text-surface-700 space-y-0.5">
                    <p className="font-bold text-surface-900">{user?.name}</p>
                    <p>{order.shippingAddress.street}</p>
                    <p>{order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}</p>
                    <p className="text-surface-500">{order.shippingAddress.country}</p>
                    {order.shippingAddress.phone && (
                      <p className="text-surface-500">📞 {order.shippingAddress.phone}</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-surface-400">No address on record</p>
              )}
            </div>

            {/* Store info */}
            {order.items?.[0]?.store && (
              <div className="card p-5">
                <h3 className="font-display font-bold text-surface-900 mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-500" /> Sold By
                </h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-100 rounded-xl flex items-center justify-center text-brand-600 font-bold text-sm">
                    {(order.items[0].store?.name || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-surface-900 text-sm">{order.items[0].store?.name || 'Bazaar Store'}</p>
                    <p className="text-xs text-surface-400">Verified Seller</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Payment + Actions */}
          <div className="space-y-4">

            {/* Payment details */}
            <div className="card p-5">
              <h3 className="font-display font-bold text-surface-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-brand-500" /> Payment
              </h3>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-surface-600">
                  <span>Method</span>
                  <span className="font-semibold text-surface-900">{order.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-surface-600">
                  <span>Status</span>
                  <span className={`font-bold ${
                    order.paymentStatus === 'PAID'    ? 'text-emerald-600' :
                    order.paymentStatus === 'PENDING' ? 'text-amber-600' :
                    order.paymentStatus === 'FAILED'  ? 'text-red-600' : 'text-surface-600'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </div>
                {order.paymentDetails?.transactionId && (
                  <div className="flex justify-between items-center text-surface-500">
                    <span>Txn ID</span>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-surface-700 truncate max-w-[120px]">
                        {order.paymentDetails.transactionId}
                      </span>
                      <button onClick={() => copyToClipboard(order.paymentDetails.transactionId, 'Transaction ID')}>
                        <Copy className="w-3 h-3 text-surface-400 hover:text-brand-500" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Price breakdown */}
                <div className="border-t border-surface-100 pt-3 mt-2 space-y-2">
                  <div className="flex justify-between text-surface-500">
                    <span>Subtotal</span>
                    <span>₹{(order.subtotal || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-surface-500">
                    <span>Shipping</span>
                    <span className={(order.shippingCharge === 0) ? 'text-emerald-600 font-medium' : ''}>
                      {order.shippingCharge === 0 ? 'FREE' : `₹${order.shippingCharge}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-surface-500">
                    <span>Tax (5%)</span>
                    <span>₹{(order.tax || 0).toLocaleString()}</span>
                  </div>
                  {(order.discount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Discount</span>
                      <span>-₹{order.discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base text-surface-900 pt-2 border-t border-surface-200">
                    <span>Total Paid</span>
                    <span className="text-gradient-brand">₹{(order.total || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-3">
              {/* Write a review after delivery */}
              {isDelivered && (
                <div className="card p-4 bg-amber-50 border-amber-200">
                  <p className="text-sm font-bold text-amber-800 mb-2 flex items-center gap-2">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> Enjoyed your order?
                  </p>
                  <p className="text-xs text-amber-700 mb-3">Share your experience and help other shoppers.</p>
                  {order.items?.slice(0, 1).map((item: any) => (
                    <Link key={item._id} href={`/product/${item.product?.slug || item.product?._id || ''}`}
                      className="btn-primary btn-sm w-full justify-center">
                      Write a Review ⭐
                    </Link>
                  ))}
                </div>
              )}

              {/* Cancel order */}
              {canCancel && (
                <button onClick={handleCancel} disabled={cancelling}
                  className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-red-600 border-2 border-red-200 hover:bg-red-50 py-3 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                  {cancelling
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Cancelling...</>
                    : <><XCircle className="w-4 h-4" /> Cancel Order</>
                  }
                </button>
              )}

              {/* Return request (after delivered) */}
              {isDelivered && (
                <button className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-surface-600 border-2 border-surface-200 hover:bg-surface-50 hover:border-surface-300 py-3 rounded-2xl transition-all">
                  <RotateCcw className="w-4 h-4" /> Request Return
                </button>
              )}

              {/* Contact support */}
              <button className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-surface-600 border-2 border-surface-200 hover:bg-surface-50 py-3 rounded-2xl transition-all">
                <MessageSquare className="w-4 h-4" /> Contact Support
              </button>
            </div>

            {/* Cancellation info */}
            {isCancelled && (
              <div className="card p-4 bg-red-50 border-red-200">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-red-700">Order Cancelled</p>
                    {order.cancellationReason && (
                      <p className="text-xs text-red-600 mt-1">{order.cancellationReason}</p>
                    )}
                    {order.cancelledAt && (
                      <p className="text-xs text-red-500 mt-1">
                        On {formatDate(order.cancelledAt, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                    {order.paymentStatus === 'PAID' && (
                      <p className="text-xs text-red-700 font-semibold mt-2">
                        💸 Refund will be processed in 3-5 business days
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
