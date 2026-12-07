"use client";

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { products } from "../data/products.js";

const serverStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export type StoreProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  badge?: string;
  image: string;
  description?: string;
};

export type CartItem = {
  product: StoreProduct;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  hydrated: boolean;
  addItem: (product: StoreProduct, amount?: number) => void;
  changeQuantity: (productId: number, amount: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  setHydrated: (hydrated: boolean) => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      addItem: (product, amount = 1) =>
        set((state) => {
          const item = state.items.find((entry) => entry.product.id === product.id);
          return {
            items: item
              ? state.items.map((entry) =>
                  entry.product.id === product.id
                    ? { ...entry, quantity: entry.quantity + amount }
                    : entry,
                )
              : [...state.items, { product, quantity: amount }],
          };
        }),
      changeQuantity: (productId, amount) =>
        set((state) => ({
          items: state.items.flatMap((item) => {
            if (item.product.id !== productId) return [item];
            const quantity = item.quantity + amount;
            return quantity > 0 ? [{ ...item, quantity }] : [];
          }),
        })),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.product.id !== productId),
        })),
      clearCart: () => set({ items: [] }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "blz-cart",
      version: 1,
      migrate: (persistedState) => {
        const previous = persistedState && typeof persistedState === "object"
          ? persistedState as { items?: CartItem[] }
          : {};
        return {
          items: (Array.isArray(previous.items) ? previous.items : []).flatMap((item) => {
            if (
              !item?.product ||
              !Number.isInteger(item.quantity) ||
              item.quantity < 1
            ) {
              return [];
            }
            const currentProduct = products.find(({ id }) => id === item.product.id);
            return currentProduct
              ? [{ product: currentProduct, quantity: item.quantity }]
              : [];
          }),
        };
      },
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? serverStorage : window.localStorage,
      ),
      skipHydration: true,
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
