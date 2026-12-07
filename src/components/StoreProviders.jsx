"use client";

import { useEffect } from "react";
import { useCartStore } from "../lib/cart-store";
import { LanguageProvider } from "./LanguageProvider";
import { ThemeProvider } from "./ThemeProvider";

export default function StoreProviders({ children }) {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return (
    <LanguageProvider>
      <ThemeProvider>{children}</ThemeProvider>
    </LanguageProvider>
  );
}
