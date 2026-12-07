
"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "./Icons.jsx";
import LanguageToggle from "./LanguageToggle";
import { useLanguage } from "./LanguageProvider";

export default function Header({
  activeCategory,
  categories,
  favoriteCount,
  itemCount,
  account,
  isDark,
  onAccountClick,
  onCategoryChange,
  onCartClick,
  onThemeToggle,
  onWishlistClick,
  onSearchChange,
  search,
}) {
  const { language, t } = useLanguage();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  return (
    <>
      {/* ANNOUNCEMENT */}
      <div className="announcement">
        <span
          className={`announcement-line${
            language === "bn" ? " announcement-bangla" : ""
          }`}
          lang={language}
        >
          <strong>{t("A little something extra:")}</strong>{" "}
          {t(
            "Free shipping on orders over ৳5,000 · Thoughtfully picked, always"
          )}
        </span>
      </div>

      <header className="site-header">
        <div className="header-inner">

          {/* BRAND LOGO */}
          <Link
            className="brand"
            href="/"
            aria-label={t("Better Life Zone home")}
          >
            <span className="brand-mark">
              <Icon name="leaf" size={21} />
            </span>

            <span className="brand-name">
              better life zone
              <span>{t("GOOD FINDS. GOOD FEELING.")}</span>
            </span>
          </Link>

          {/* SEARCH */}
          <label className="search-wrap">
            <Icon name="search" size={17} />

            <input
              type="search"
              placeholder={t("Search for something lovely...")}
              aria-label={t("Search products")}
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>

          {/* HEADER ACTIONS */}
          <div className="header-actions">

            {/* WISHLIST */}
            <button
              className="action-link icon-action"
              type="button"
              aria-label={`${t("View saved finds")}, ${favoriteCount} ${t("items")}`}
              onClick={onWishlistClick}
            >
              <Icon name="heart" />
              <span className="action-label">{t("Saved")}</span>

              {favoriteCount > 0 && (
                <span className="cart-count">{favoriteCount}</span>
              )}
            </button>

            {/* ACCOUNT */}
            {account ? (
              <div className="account-menu-wrap">

                <button
                  className="action-link account-menu-trigger"
                  type="button"
                  aria-label={t("Your account")}
                  aria-expanded={accountMenuOpen}
                  onClick={() =>
                    setAccountMenuOpen((previous) => !previous)
                  }
                >
                  <Icon name="account" />

                  <span className="action-label">
                    {account.name || t("My Account")}
                  </span>

                  <span className="account-arrow">
                    {accountMenuOpen ? "▲" : "▼"}
                  </span>
                </button>

                {/* ACCOUNT DROPDOWN */}
                {accountMenuOpen && (
                  <div className="account-dropdown">

                    <div className="account-dropdown-header">
                      <strong>
                        {account.name || t("Welcome")}
                      </strong>

                      <span>{account.email || ""}</span>
                    </div>

                    <div className="account-dropdown-divider" />

                    {/* CUSTOMER DASHBOARD */}
                    <Link
                      href="/dashboard"
                      className="account-dropdown-item"
                      onClick={() => setAccountMenuOpen(false)}
                    >
                      <Icon name="account" />
                      <span>Customer Dashboard</span>
                    </Link>

                  </div>
                )}
              </div>
            ) : (
              <Link
                className="action-link"
                href="/sign-in"
                aria-label={t("Sign in")}
              >
                <Icon name="account" />
                <span className="action-label">{t("Sign in")}</span>
              </Link>
            )}

            {/* LANGUAGE */}
            <LanguageToggle className="action-link language-toggle" />

            {/* DARK / LIGHT MODE */}
            <button
              className="action-link icon-action theme-toggle"
              type="button"
              aria-label={t(
                `Switch to ${isDark ? "light" : "dark"} mode`
              )}
              onClick={onThemeToggle}
            >
              <Icon name={isDark ? "sun" : "moon"} />

              <span className="action-label">
                {t(isDark ? "Light" : "Dark")}
              </span>
            </button>

            {/* SHOPPING BAG */}
            <button
              className="action-link cart-button"
              type="button"
              aria-label={`${t("Open shopping bag")}, ${itemCount} ${t("items")}`}
              onClick={onCartClick}
            >
              <Icon name="bag" />
              <span className="action-label">{t("Bag")}</span>
              <span className="cart-count">{itemCount}</span>
            </button>

          </div>
        </div>

        {/* CATEGORY NAVIGATION */}
        <nav className="category-nav" aria-label={t("Shop categories")}>
          <div className="category-nav-inner">
            {categories.map((category) => (
              <button
                className={`nav-item${
                  activeCategory === category.value ? " active" : ""
                }`}
                type="button"
                key={category.value}
                aria-pressed={activeCategory === category.value}
                onClick={() => onCategoryChange(category.value)}
              >
                {t(category.label)}
              </button>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
