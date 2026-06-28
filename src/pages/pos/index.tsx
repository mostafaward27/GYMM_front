import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  User,
  CreditCard,
  Percent,
  CheckCircle,
  Loader2,
} from 'lucide-react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  maxStock: number;
}

export const POSPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Search & Cart states
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Checkout configurations
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'INSTAPAY' | 'VODAFONE_CASH' | 'SPLIT'>('CASH');

  // Split payment allocations
  const [cashAmount, setCashAmount] = useState(0);
  const [cardAmount, setCardAmount] = useState(0);

  // Invoice Receipt display modal
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);

  // Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/inventory/categories');
      return res.data.data;
    },
  });

  // Fetch Products Catalog
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', productSearch, selectedCategoryId],
    queryFn: async () => {
      const res = await api.get('/inventory/products', {
        params: { search: productSearch, categoryId: selectedCategoryId },
      });
      return res.data.data;
    },
  });

  // Fetch Members to link transaction
  const { data: membersData } = useQuery({
    queryKey: ['members', memberSearch],
    queryFn: async () => {
      if (!memberSearch) return [];
      const res = await api.get('/members', { params: { search: memberSearch, limit: 5 } });
      return res.data.data.members;
    },
    enabled: memberSearch.length > 2,
  });

  const members = membersData || [];

  // Add Item to Cart
  const addToCart = (product: any) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stockQuantity) {
        toast.error(`Insufficient stock! Only ${product.stockQuantity} items left.`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setCart([
        ...cart,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          quantity: 1,
          maxStock: product.stockQuantity,
        },
      ]);
    }
  };

  // Cart Adjustments
  const incrementQty = (id: string) => {
    const item = cart.find((i) => i.id === id);
    if (item && item.quantity < item.maxStock) {
      setCart(cart.map((i) => (i.id === id ? { ...i, quantity: i.quantity + 1 } : i)));
    } else {
      toast.error('Limit reached based on catalog stock count');
    }
  };

  const decrementQty = (id: string) => {
    const item = cart.find((i) => i.id === id);
    if (item && item.quantity > 1) {
      setCart(cart.map((i) => (i.id === id ? { ...i, quantity: i.quantity - 1 } : i)));
    } else {
      removeFromCart(id);
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const taxRate = 14; // VAT 14%
  const taxableAmount = Math.max(0, subtotal - discount);
  const taxAmount = (taxableAmount * taxRate) / 100;
  const netTotal = taxableAmount + taxAmount;

  // Checkout Mutation
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const itemsPayload = cart.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
      }));

      const body: any = {
        items: itemsPayload,
        paymentMethod,
        discount,
        memberId: selectedMemberId || null,
      };

      if (paymentMethod === 'SPLIT') {
        body.splitDetails = [
          { method: 'CASH', amount: cashAmount },
          { method: 'CARD', amount: cardAmount },
        ];
      }

      return api.post('/pos/checkout', body);
    },
    onSuccess: (res) => {
      setReceiptData(res.data.data);
      setIsReceiptOpen(true);
      toast.success('Transaction checkout completed');
      
      // Reset
      setCart([]);
      setDiscount(0);
      setSelectedMemberId('');
      setMemberSearch('');
      setCashAmount(0);
      setCardAmount(0);
      
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Checkout failed');
    },
  });

  const handleCheckoutSubmit = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (paymentMethod === 'SPLIT') {
      const totalSplit = cashAmount + cardAmount;
      if (Math.abs(totalSplit - netTotal) > 0.05) {
        toast.error(`Allocated split amount (EGP ${totalSplit}) must match total (EGP ${netTotal.toFixed(2)})`);
        return;
      }
    }

    checkoutMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <ShoppingCart className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('pos')}</h1>
          <p className="text-sm text-slate-400">Process suplement orders and split-billing invoice logs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Product Browser Catalog */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 relative">
              <Input
                placeholder="Search products by name, barcode..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="pl-10"
              />
              <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
            </div>

            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50"
            >
              <option value="">All Categories</option>
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {productsLoading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="glass border border-slate-800/80 rounded-2xl p-16 text-center text-slate-500">
              No products found in directory.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {products.map((product: any) => {
                const outOfStock = product.stockQuantity <= 0;
                return (
                  <div
                    key={product.id}
                    className="glass border border-slate-800 rounded-2xl p-4 flex flex-col gap-4 shadow-md justify-between"
                  >
                    <div>
                      <h4 className="font-semibold text-white">{product.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">Barcode: {product.barcode}</p>
                    </div>
                    <div className="flex justify-between items-center mt-2 border-t border-slate-900 pt-3">
                      <div>
                        <p className="text-sm font-black text-primary">EGP {product.price}</p>
                        <span className={`text-[10px] ${outOfStock ? 'text-rose-500 font-bold' : 'text-slate-500'}`}>
                          {outOfStock ? 'Out of stock' : `${product.stockQuantity} units left`}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        disabled={outOfStock}
                        onClick={() => addToCart(product)}
                        className="rounded-lg"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Cart Summary Panel */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-5 shadow-xl">
            <h3 className="font-bold text-md text-white border-b border-slate-900 pb-3 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" /> Invoice Summary
            </h3>

            {/* Cart Items List */}
            <div className="flex flex-col gap-3 max-h-[220px] overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <p className="text-slate-500 text-xs py-6 text-center">Your shopping cart is empty.</p>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 text-xs bg-slate-900/30 p-2.5 border border-slate-900 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-200 truncate">{item.name}</p>
                      <p className="text-[10px] text-slate-500 mt-1">EGP {item.price} each</p>
                    </div>
                    <div className="flex items-center gap-2 border border-slate-800 bg-slate-950 rounded-lg p-1">
                      <button onClick={() => decrementQty(item.id)} className="text-slate-400 hover:text-slate-200">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-slate-200 w-4 text-center">{item.quantity}</span>
                      <button onClick={() => incrementQty(item.id)} className="text-slate-400 hover:text-slate-200">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-rose-400 hover:text-rose-300 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Member linkage select */}
            <div className="border-t border-slate-900 pt-4 flex flex-col gap-2 relative">
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-primary" /> Link Gym Member (Optional)
              </span>
              <Input
                placeholder="Search member by name..."
                value={memberSearch}
                onChange={(e) => {
                  setMemberSearch(e.target.value);
                  if (!e.target.value) setSelectedMemberId('');
                }}
              />
              {members.length > 0 && memberSearch && (
                <div className="absolute top-[68px] inset-x-0 bg-slate-950 border border-slate-850 rounded-xl p-1.5 z-10 shadow-2xl flex flex-col gap-1">
                  {members.map((m: any) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedMemberId(m.id);
                        setMemberSearch(`${m.firstName} ${m.lastName}`);
                        // Clear list
                        setMemberSearch('');
                        setSelectedMemberId(m.id);
                      }}
                      className="text-left w-full px-3 py-2 text-xs text-slate-300 hover:bg-slate-900 rounded-lg font-medium"
                    >
                      {m.firstName} {m.lastName} ({m.phone})
                    </button>
                  ))}
                </div>
              )}
              {selectedMemberId && (
                <span className="text-xs text-emerald-400 font-medium">Linked member ID: {selectedMemberId.slice(0, 8)}...</span>
              )}
            </div>

            {/* Pricing ledger */}
            <div className="border-t border-slate-900 pt-4 flex flex-col gap-3 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-slate-200">EGP {subtotal.toFixed(2)}</span>
              </div>

              {/* Discount selection */}
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1"><Percent className="w-3.5 h-3.5" /> Discount</span>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-24 bg-slate-950 border border-slate-900 rounded-lg px-2 py-1 text-right text-xs text-white"
                />
              </div>

              <div className="flex justify-between">
                <span>Value-Added Tax (14% VAT)</span>
                <span className="text-slate-200">EGP {taxAmount.toFixed(2)}</span>
              </div>

              <div className="flex justify-between border-t border-slate-900 pt-3 text-sm font-black text-white">
                <span>Grand Total</span>
                <span className="text-primary text-md">EGP {netTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="border-t border-slate-900 pt-4 flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-primary" /> Payment Method
                </label>
                <select
                  className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                  value={paymentMethod}
                  onChange={(e: any) => setPaymentMethod(e.target.value)}
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Visa / Card</option>
                  <option value="INSTAPAY">Instapay</option>
                  <option value="VODAFONE_CASH">Vodafone Cash</option>
                  <option value="SPLIT">Split Payment</option>
                </select>
              </div>

              {/* Split payment inputs */}
              {paymentMethod === 'SPLIT' && (
                <div className="flex flex-col gap-2 bg-slate-900/20 border border-slate-900 p-3 rounded-xl text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <span>Cash Amount</span>
                    <input
                      type="number"
                      value={cashAmount}
                      onChange={(e) => setCashAmount(Number(e.target.value))}
                      className="w-24 bg-slate-950 border border-slate-900 rounded-lg px-2 py-1 text-right text-white"
                    />
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span>Card Amount</span>
                    <input
                      type="number"
                      value={cardAmount}
                      onChange={(e) => setCardAmount(Number(e.target.value))}
                      className="w-24 bg-slate-950 border border-slate-900 rounded-lg px-2 py-1 text-right text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <Button
              className="w-full mt-2"
              disabled={cart.length === 0}
              onClick={handleCheckoutSubmit}
              isLoading={checkoutMutation.isPending}
            >
              Checkout & Print Receipt
            </Button>
          </div>
        </div>
      </div>

      {/* Invoice receipt modal */}
      {receiptData && (
        <Modal isOpen={isReceiptOpen} onClose={() => setIsReceiptOpen(false)} title="Invoice Receipt" size="sm">
          <div className="flex flex-col gap-4 text-xs font-medium text-slate-300">
            <div className="flex flex-col items-center gap-2 text-center border-b border-slate-900 pb-4">
              <CheckCircle className="w-10 h-10 text-emerald-500" />
              <h3 className="font-bold text-sm text-white">TRANSACTION SUCCESS</h3>
              <p className="font-mono text-slate-500">Invoice: {receiptData.invoiceNumber}</p>
            </div>

            {/* List of checked-out products */}
            <div className="flex flex-col gap-1.5 border-b border-slate-900 pb-3">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Purchased items</p>
              {receiptData.items?.map((item: string, idx: number) => (
                <div key={idx} className="flex justify-between">
                  <span className="text-slate-300">{item}</span>
                </div>
              ))}
            </div>

            {/* Receipt calculation details */}
            <div className="flex flex-col gap-2 border-b border-slate-900 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>EGP {receiptData.subtotal?.toFixed(2)}</span>
              </div>
              {Number(receiptData.discount) > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount</span>
                  <span>- EGP {receiptData.discount?.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">VAT (14%)</span>
                <span>EGP {receiptData.taxAmount?.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-between text-sm font-black text-white py-1">
              <span>Final Total Paid</span>
              <span className="text-primary">EGP {receiptData.finalAmount?.toFixed(2)}</span>
            </div>

            <div className="text-[10px] text-slate-500 text-center mt-4">
              Thank you for shopping at AURA!
            </div>
            
            <Button variant="outline" className="w-full mt-2 gap-2 border-slate-800" onClick={() => window.print()}>
              <Receipt className="w-4 h-4" /> Print Invoice (PDF)
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default POSPage;
