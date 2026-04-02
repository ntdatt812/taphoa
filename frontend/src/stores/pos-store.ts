import { create } from 'zustand';

export interface CartItem {
  productId: string;
  productUnitId: string;
  productName: string;
  unitName: string;
  conversionRate: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  maxStock: number;
}

interface PosStore {
  cart: CartItem[];
  customerId: string | null;
  customerName: string;
  customerGroupId: string | null;
  discountAmount: number;
  paymentMethod: 'CASH' | 'TRANSFER' | 'MIXED';
  paidAmount: number;

  addToCart: (item: Omit<CartItem, 'quantity' | 'discount'>) => void;
  removeFromCart: (index: number) => void;
  updateQuantity: (index: number, qty: number) => void;
  updateDiscount: (index: number, discount: number) => void;
  updateUnitPrice: (index: number, price: number) => void;
  setUnitPrice: (index: number, price: number) => void;
  setCustomer: (id: string | null, name: string, customerGroupId?: string | null) => void;
  setDiscountAmount: (amount: number) => void;
  setPaymentMethod: (method: 'CASH' | 'TRANSFER' | 'MIXED') => void;
  setPaidAmount: (amount: number) => void;
  clearCart: () => void;

  getSubtotal: () => number;
  getTotalAmount: () => number;
  getDebtAmount: () => number;
  getChangeAmount: () => number;
}

export const usePosStore = create<PosStore>((set, get) => ({
  cart: [],
  customerId: null,
  customerName: '',
  customerGroupId: null,
  discountAmount: 0,
  paymentMethod: 'CASH',
  paidAmount: 0,

  addToCart: (item) => {
    set((state) => {
      const existingIndex = state.cart.findIndex(
        (c) => c.productUnitId === item.productUnitId,
      );
      if (existingIndex !== -1) {
        const updatedCart = [...state.cart];
        updatedCart[existingIndex] = {
          ...updatedCart[existingIndex],
          quantity: updatedCart[existingIndex].quantity + 1,
        };
        return { cart: updatedCart };
      }
      return {
        cart: [...state.cart, { ...item, quantity: 1, discount: 0 }],
      };
    });
  },

  removeFromCart: (index) => {
    set((state) => ({
      cart: state.cart.filter((_, i) => i !== index),
    }));
  },

  updateQuantity: (index, qty) => {
    set((state) => {
      const updatedCart = [...state.cart];
      if (qty <= 0) {
        return { cart: updatedCart.filter((_, i) => i !== index) };
      }
      updatedCart[index] = { ...updatedCart[index], quantity: qty };
      return { cart: updatedCart };
    });
  },

  updateDiscount: (index, discount) => {
    set((state) => {
      const updatedCart = [...state.cart];
      updatedCart[index] = { ...updatedCart[index], discount };
      return { cart: updatedCart };
    });
  },

  updateUnitPrice: (index, price) => {
    set((state) => {
      const updatedCart = [...state.cart];
      updatedCart[index] = { ...updatedCart[index], unitPrice: price };
      return { cart: updatedCart };
    });
  },

  setUnitPrice: (index, price) => {
    set((state) => {
      const updatedCart = [...state.cart];
      updatedCart[index] = { ...updatedCart[index], unitPrice: price };
      return { cart: updatedCart };
    });
  },

  setCustomer: (id, name, customerGroupId = null) =>
    set({ customerId: id, customerName: name, customerGroupId }),

  setDiscountAmount: (amount) => set({ discountAmount: amount }),

  setPaymentMethod: (method) => set({ paymentMethod: method }),

  setPaidAmount: (amount) => set({ paidAmount: amount }),

  clearCart: () =>
    set({
      cart: [],
      customerId: null,
      customerName: '',
      customerGroupId: null,
      discountAmount: 0,
      paymentMethod: 'CASH',
      paidAmount: 0,
    }),

  getSubtotal: () => {
    const { cart } = get();
    return cart.reduce((sum, item) => {
      const lineTotal = item.unitPrice * item.quantity;
      const lineDiscount = item.discount * item.quantity;
      return sum + lineTotal - lineDiscount;
    }, 0);
  },

  getTotalAmount: () => {
    const { discountAmount } = get();
    const subtotal = get().getSubtotal();
    return Math.max(0, subtotal - discountAmount);
  },

  getDebtAmount: () => {
    const total = get().getTotalAmount();
    const { paidAmount } = get();
    return Math.max(0, total - paidAmount);
  },

  getChangeAmount: () => {
    const total = get().getTotalAmount();
    const { paidAmount } = get();
    return Math.max(0, paidAmount - total);
  },
}));
