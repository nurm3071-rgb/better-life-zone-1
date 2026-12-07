"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { categories } from "../data/products.js";
import { useCartStore } from "../lib/cart-store";
import { useTheme } from "./ThemeProvider";
import Icon from "./Icons.jsx";
import LanguageToggle from "./LanguageToggle";
import { useLanguage } from "./LanguageProvider";

export default function ProductHeader() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const itemCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  );
  const { theme, toggleTheme } = useTheme();
  const { language, t } = useLanguage();

  function submitSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    router.push(`/${params.size ? `?${params.toString()}` : ""}#shop`);
  }

  return (
    <>
      <div className="announcement">
        <span
          className={`announcement-line${language === "bn" ? " announcement-bangla" : ""}`}
          lang={language}
        >
          <strong>{t("A little something extra:")}</strong>{" "}
          {t("Free shipping on orders over ৳5,000 · Thoughtfully picked, always")}
        </span>
      </div>
      <header className="product-page-header">
        <div className="product-page-header-inner">
          <Link className="brand" href="/" aria-label={t("Better Life Zone home")}>
            <span className="brand-mark"><Icon name="leaf" size={20} /></span>
            <span className="brand-name">
              better life zone
              <span>{t("GOOD FINDS. GOOD FEELING.")}</span>
            </span>
          </Link>
          <form className="search-wrap product-page-search" onSubmit={submitSearch}>
            <Icon name="search" size={17} />
            <input
              type="search"
              placeholder={t("Search for something lovely...")}
              aria-label={t("Search products")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </form>
          <div className="product-page-actions">
            <button type="button" className="product-page-action" onClick={() => router.push("/?account=1")}>
              <Icon name="account" size={19} />
              <span>{t("Account")}</span>
            </button>
            <LanguageToggle className="product-page-action language-toggle" />
            <button
              type="button"
              className="product-page-action"
              onClick={toggleTheme}
              aria-label={t(`Switch to ${theme === "dark" ? "light" : "dark"} mode`)}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
            <Link className="product-page-action bag-link" href="/?openBag=1">
              <Icon name="bag" size={19} />
              <span>{t("Bag")}</span>
              <span className="cart-count">{itemCount}</span>
            </Link>
          </div>
        </div>
        <nav className="product-page-nav" aria-label={t("Shop categories")}>
          {categories.map((category) => (
            <Link
              href={`/?category=${encodeURIComponent(category.value)}#shop`}
              key={category.value}
            >
              {t(category.label)}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
