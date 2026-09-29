import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Pill,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Truck,
  ShieldCheck,
  AlertCircle,
  Clock,
  ArrowRight,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { Medicine, CartItem } from '../../types/index.js';

export const PatientMedicines: React.FC = () => {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [ordering, setOrdering] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMedicines();
    const saved = localStorage.getItem('hemocare_cart');
    if (saved) {
      try {
        setCart(JSON.parse(saved));
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('hemocare_cart', JSON.stringify(cart));
  }, [cart]);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{ success: boolean; medicines: Medicine[] }>('/patient/medicines');
      if (res.data?.success) {
        setMedicines(res.data.medicines || []);
      }
    } catch {
      setError('Failed to load medicines catalog.');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['ALL', 'Pain Relief', 'Vitamins', 'Antibiotics', 'Diabetes', 'Cardiac', 'Hydration', 'Allergy', 'First Aid'];

  const filteredMedicines = medicines.filter((med) => {
    const matchesSearch =
      med.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || (med.category && med.category.toLowerCase() === selectedCategory.toLowerCase());
    return matchesSearch && matchesCat;
  });

  const addToCart = (med: Medicine) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.medicine.id === med.id);
      if (existing) {
        return prev.map((item) =>
          item.medicine.id === med.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { medicine: med, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.medicine.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.medicine.id !== id));
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.medicine.price * item.quantity, 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!deliveryAddress.trim()) {
      setError('Please provide a complete delivery address.');
      return;
    }

    try {
      setOrdering(true);
      setError(null);
      const items = cart.map((item) => ({
        id: item.medicine.id,
        name: item.medicine.name,
        price: item.medicine.price,
        quantity: item.quantity,
        imageUrl: item.medicine.imageUrl || '',
      }));

      const res = await axiosClient.post<{ success: boolean; message: string; order: any }>(
        '/patient/medicines/order',
        {
          items,
          totalAmount: cartTotal,
          deliveryAddress: deliveryAddress.trim(),
        }
      );

      if (res.data?.success) {
        setCart([]);
        localStorage.removeItem('hemocare_cart');
        setOrderSuccess('Your medicine order has been placed successfully!');
        toast.success('Order placed successfully');
        setIsCartOpen(false);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to place order.';
      setError(msg);
      toast.error(msg);
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Pill className="w-3.5 h-3.5 text-sky-500" />
            <span>Certified Pharmacy Grid</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Prescription & Daily Medicines
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Order certified medications and health supplements directly with climate-controlled doorstep delivery.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => navigate('/patient/orders')}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-btn bg-mist-100 hover:bg-mist-200 text-ink-700 text-xs font-medium transition-calm"
          >
            <Package className="w-4 h-4 text-ink-500" />
            <span>Track Orders</span>
          </button>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-btn text-xs font-semibold shadow-soft hover-lift transition-calm"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart ({cartItemCount})</span>
            {cartItemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 bg-river-800 text-white text-[10px] font-bold rounded-full">
                ₹{cartTotal}
              </span>
            )}
          </button>
        </div>
      </div>

      {orderSuccess && (
        <div className="p-4 rounded-2xl bg-mint-100/80 border border-mint-300/80 text-river-800 text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-river-600" />
            <span>{orderSuccess}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/patient/orders')}
              className="px-3 py-1 bg-river-600 text-white text-xs font-medium rounded-btn hover:bg-river-700 transition-calm"
            >
              View Order
            </button>
            <button onClick={() => setOrderSuccess(null)} className="hover:underline">Dismiss</button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-danger text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {/* Search & Categories Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-2xl border border-sky-100 shadow-soft">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search medicine by name or use..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-calm ${
                selectedCategory === cat
                  ? 'bg-sky-500 text-white shadow-soft font-semibold'
                  : 'bg-mist-50 text-ink-600 hover:bg-sky-50 hover:text-river-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="calm-card p-4 animate-pulse space-y-3">
              <div className="h-32 bg-sky-50 rounded-xl"></div>
              <div className="h-4 bg-sky-100 rounded w-1/2"></div>
              <div className="h-3 bg-sky-50 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : filteredMedicines.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
          <Pill className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Medicines Matching Filter</h3>
          <p>Try resetting the category filter or keyword.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredMedicines.map((med) => {
            const inCart = cart.find((i) => i.medicine.id === med.id);
            return (
              <div
                key={med.id}
                className="calm-card flex flex-col justify-between overflow-hidden hover-lift transition-calm group"
              >
                <div className="relative h-40 bg-sky-50/50 flex items-center justify-center p-3 border-b border-sky-100/60">
                  {med.imageUrl ? (
                    <img
                      src={med.imageUrl}
                      alt={med.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                      <Pill className="w-6 h-6" />
                    </div>
                  )}

                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/90 text-ink-600 border border-sky-100">
                    {med.stock > 0 ? `${med.stock} in stock` : 'Out of stock'}
                  </span>

                  {med.category && (
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/90 text-river-700 shadow-xs">
                      {med.category}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-heading font-semibold text-xs text-ink-900 line-clamp-1">{med.name}</h3>
                    <p className="text-[11px] text-ink-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {med.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-sky-50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-ink-400 block font-medium">Price</span>
                      <span className="text-base font-heading font-bold text-ink-900">₹{med.price}</span>
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 bg-sky-50 border border-sky-200 rounded-btn p-1">
                        <button
                          onClick={() => updateQuantity(med.id, -1)}
                          className="w-6 h-6 flex items-center justify-center rounded-btn bg-white text-ink-700 hover:text-danger text-xs"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold px-1 text-river-700">
                          {inCart.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(med.id, 1)}
                          disabled={inCart.quantity >= med.stock}
                          className="w-6 h-6 flex items-center justify-center rounded-btn bg-white text-ink-700 hover:text-sky-600 text-xs disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(med)}
                        disabled={med.stock <= 0}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-btn bg-sky-500 hover:bg-sky-600 disabled:bg-mist-100 text-white disabled:text-ink-400 text-xs font-medium shadow-soft hover-lift transition-calm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink-900/30 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-soft-lg flex flex-col justify-between border-l border-sky-100 animate-in slide-in-from-right duration-200">
            <div className="p-4 border-b border-sky-100 flex items-center justify-between bg-sky-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-sm text-ink-900">Your Health Cart</h3>
                  <p className="text-[11px] text-ink-500">{cart.length} item(s) selected</p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-7 h-7 rounded-btn bg-mist-100 text-ink-600 flex items-center justify-center hover:bg-mist-200"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-xs text-ink-500 space-y-2">
                  <ShoppingCart className="w-10 h-10 text-sky-200 mx-auto" />
                  <p>Your cart is empty.</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.medicine.id}
                    className="p-3 bg-mist-50/80 rounded-xl border border-sky-100/60 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-ink-900 truncate">{item.medicine.name}</h4>
                      <p className="text-[11px] text-ink-500">₹{item.medicine.price} each</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-white border border-sky-100 rounded-btn px-1.5 py-0.5">
                        <button onClick={() => updateQuantity(item.medicine.id, -1)}>
                          <Minus className="w-3 h-3 text-ink-500" />
                        </button>
                        <span className="text-xs font-semibold px-1 text-ink-900">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.medicine.id, 1)}>
                          <Plus className="w-3 h-3 text-ink-500" />
                        </button>
                      </div>

                      <span className="font-semibold text-ink-900 w-12 text-right">
                        ₹{item.medicine.price * item.quantity}
                      </span>

                      <button onClick={() => removeFromCart(item.medicine.id)} className="text-ink-400 hover:text-danger p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {cart.length > 0 && (
                <div className="pt-3 border-t border-sky-100 space-y-2 text-xs">
                  <label className="block text-ink-700 font-medium">Delivery Address *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Enter complete building, street, landmark, and pincode..."
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                  <div className="flex items-center gap-1.5 text-[11px] text-river-700">
                    <Truck className="w-3.5 h-3.5 text-sky-500" />
                    <span>Express doorstep dispatch from clinical central storage</span>
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 border-t border-sky-100 bg-sky-50/40 space-y-3">
                <div className="flex justify-between text-xs font-medium text-ink-700">
                  <span>Grand Total:</span>
                  <span className="font-bold text-sm text-ink-900">₹{cartTotal}</span>
                </div>
                <button
                  onClick={handlePlaceOrder}
                  disabled={ordering}
                  className="w-full py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {ordering ? (
                    <>
                      <Clock className="w-3.5 h-3.5 animate-spin" />
                      <span>Placing Order...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Confirm & Place Order</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientMedicines;
