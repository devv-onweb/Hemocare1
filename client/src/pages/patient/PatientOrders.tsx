import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient.js';
import { MedicineOrder } from '../../types/index.js';

export const PatientOrders: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<MedicineOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await axiosClient.get<{ success: boolean; orders: MedicineOrder[] }>('/patient/orders');
      if (res.data?.success) {
        setOrders(res.data.orders || []);
      }
    } catch {
      setError('Unable to fetch orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), 25000);
    return () => clearInterval(interval);
  }, []);

  const steps = [
    { key: 'Placed', label: 'Placed', icon: Clock },
    { key: 'Packed', label: 'Packed', icon: Package },
    { key: 'Out for Delivery', label: 'Out for Delivery', icon: Truck },
    { key: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'Placed':
        return 0;
      case 'Packed':
        return 1;
      case 'Out for Delivery':
        return 2;
      case 'Delivered':
        return 3;
      default:
        return 0;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Package className="w-3.5 h-3.5 text-sky-500" />
            <span>Order Fulfillment Telemetry</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Medicine Orders & Tracking
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Live status tracking for your prescribed medications and clinical deliveries.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-mist-100 hover:bg-mist-200 text-ink-700 rounded-btn text-xs font-medium transition-calm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <button
            onClick={() => navigate('/patient/medicines')}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-btn text-xs font-semibold shadow-soft hover-lift transition-calm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>New Order</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-danger text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="calm-card p-6 animate-pulse space-y-3">
              <div className="h-4 bg-sky-100 rounded w-1/4"></div>
              <div className="h-10 bg-sky-50 rounded-xl"></div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-3">
          <Package className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Medicine Orders Found</h3>
          <p>Order prescription medicines or supplements to track delivery.</p>
          <button
            onClick={() => navigate('/patient/medicines')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs shadow-soft transition-calm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Browse Catalog</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const currentStepIdx = getStepIndex(order.status);
            const parsedItems = Array.isArray(order.items)
              ? order.items
              : typeof order.items === 'string'
              ? JSON.parse(order.items)
              : [];

            return (
              <div key={order.id} className="calm-card overflow-hidden hover-lift transition-calm">
                {/* Header */}
                <div className="p-5 bg-sky-50/40 border-b border-sky-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-semibold text-ink-900">
                        Order #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                          order.status === 'Delivered'
                            ? 'bg-mint-100 text-river-700'
                            : order.status === 'Out for Delivery'
                            ? 'bg-sky-100 text-river-700 animate-pulse'
                            : 'bg-mist-100 text-ink-700'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-500 mt-0.5">
                      Placed on {new Date(order.createdAt).toLocaleDateString()} at{' '}
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-ink-400 block font-medium">Total Amount</span>
                    <span className="text-base font-heading font-bold text-ink-900">₹{order.totalAmount}</span>
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="p-6 bg-white border-b border-sky-50">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-1 bg-mist-200 z-0" />
                    <div
                      className="absolute top-1/2 left-0 -translate-y-1/2 h-1 bg-sky-500 transition-all duration-300 z-0"
                      style={{ width: `${(currentStepIdx / (steps.length - 1)) * 100}%` }}
                    />

                    {steps.map((step, idx) => {
                      const Icon = step.icon;
                      const isCompleted = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;

                      return (
                        <div key={step.key} className="relative z-10 flex flex-col items-center">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-calm ${
                              isCurrent
                                ? 'bg-sky-500 text-white ring-4 ring-sky-100 shadow-soft scale-105'
                                : isCompleted
                                ? 'bg-sky-500 text-white'
                                : 'bg-white text-ink-400 border border-mist-200'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span
                            className={`mt-1.5 text-[10px] font-medium ${
                              isCompleted ? 'text-ink-900 font-semibold' : 'text-ink-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Items & Address */}
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-ink-600 uppercase tracking-wider block">
                      Ordered Items
                    </span>
                    <div className="p-3 bg-mist-50/70 rounded-xl border border-sky-100/60 divide-y divide-sky-50">
                      {parsedItems.map((item: any, i: number) => (
                        <div key={i} className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between">
                          <span className="text-ink-800">
                            {item.quantity}x {item.name}
                          </span>
                          <span className="font-medium text-ink-900">₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-ink-600 uppercase tracking-wider block">
                      Delivery Destination
                    </span>
                    <div className="p-3 bg-mist-50/70 rounded-xl border border-sky-100/60 space-y-1.5 text-ink-700">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-sky-500 mt-0.5 flex-shrink-0" />
                        <span className="leading-relaxed">{order.deliveryAddress || 'Registered Home Address'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-river-700 pt-1 border-t border-sky-100/50">
                        <ShieldCheck className="w-3 h-3 text-sky-500" />
                        <span>Tamper-proof sealed cold chain delivery</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PatientOrders;
