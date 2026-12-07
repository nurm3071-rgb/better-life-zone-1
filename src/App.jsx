import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CartDrawer from "./components/CartDrawer.jsx";
import CategoryShowcase from "./components/CategoryShowcase.jsx";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import Newsletter from "./components/Newsletter.jsx";
import ProductCard from "./components/ProductCard.jsx";
import QuickViewDialog from "./components/QuickViewDialog.jsx";
import Icon from "./components/Icons.jsx";
import { useTheme } from "./components/ThemeProvider";
import { useCartStore } from "./lib/cart-store";
import { categories, products } from "./data/products.js";
import { useLanguage } from "./components/LanguageProvider";

function getVisibleProducts(category, query, sort, favorites, onlyFavorites, t) {
  const normalizedQuery = query.trim().toLowerCase();
  const visible = products.filter((product) => {
    const matchesCategory =
      category === "All" || product.category === category;
    const matchesFavorite = !onlyFavorites || favorites.has(product.id);
    const matchesQuery =
      !normalizedQuery ||
      `${product.name} ${product.category} ${t(product.name)} ${t(product.category)}`
        .toLowerCase()
        .includes(normalizedQuery);
    return matchesCategory && matchesFavorite && matchesQuery;
  });

  if (sort === "price-low") visible.sort((a, b) => a.price - b.price);
  if (sort === "price-high") visible.sort((a, b) => b.price - a.price);
  if (sort === "rating") visible.sort((a, b) => b.rating - a.rating);
  return visible;
}

export default function App() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [favorites, setFavorites] = useState(() => new Set());
  const [showFavorites, setShowFavorites] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [account, setAccount] = useState(null);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [sellerUpgradeError, setSellerUpgradeError] = useState("");
  const [isUpgradingSeller, setIsUpgradingSeller] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const cartItems = useCartStore((state) => state.items);
  const addCartItem = useCartStore((state) => state.addItem);
  const changeCartQuantity = useCartStore((state) => state.changeQuantity);
  const removeCartItem = useCartStore((state) => state.removeItem);
  const wasCartOpen = useRef(false);
  const visibleProducts = useMemo(
    () => getVisibleProducts(activeCategory, search, sort, favorites, showFavorites, t),
    [activeCategory, search, sort, favorites, showFavorites, t],
  );
  const itemCount = useMemo(
    () => cartItems.reduce((count, item) => count + item.quantity, 0),
    [cartItems],
  );
  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, { product, quantity }) => total + product.price * quantity,
        0,
      ),
    [cartItems],
  );
  const closeQuickView = useCallback(() => setQuickViewProduct(null), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeoutId = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then(async (response) => {
        if (response.ok) setAccount((await response.json()).user);
      })
      .catch((error) => console.error("Could not restore the signed-in account:", error));
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const resetToken = url.searchParams.get("resetToken");
    if (resetToken) {
      window.location.replace(`/reset-password?token=${encodeURIComponent(resetToken)}`);
      return;
    }
    if (url.searchParams.get("account") === "1") {
      url.searchParams.delete("account");
      window.location.replace(`/sign-in${url.search}${url.hash}`);
      return;
    }
    const category = url.searchParams.get("category");
    if (categories.some((item) => item.value === category)) {
      setActiveCategory(category);
      url.searchParams.delete("category");
    }
    const searchQuery = url.searchParams.get("search");
    if (searchQuery) {
      setSearch(searchQuery);
      url.searchParams.delete("search");
    }
    if (url.searchParams.get("openBag") === "1") {
      setIsCartOpen(true);
      url.searchParams.delete("openBag");
    }
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    if (!isCartOpen) {
      document.body.style.overflow = "";
      if (wasCartOpen.current) {
        wasCartOpen.current = false;
        document.getElementById("open-cart")?.focus();
      }
      return undefined;
    }

    wasCartOpen.current = true;
    document.body.style.overflow = "hidden";
    document.querySelector(".close-drawer")?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") setIsCartOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isCartOpen]);

  function addToCart(product) {
    addCartItem(product);
    setToast(`${t(product.name)} ${t("added to your bag")}`);
  }

  function changeQuantity(productId, amount) {
    changeCartQuantity(productId, amount);
  }

  function toggleFavorite(product) {
    const wasFavorite = favorites.has(product.id);
    setFavorites((currentFavorites) => {
      const nextFavorites = new Set(currentFavorites);
      if (wasFavorite) {
        nextFavorites.delete(product.id);
      } else {
        nextFavorites.add(product.id);
      }
      return nextFavorites;
    });
    setToast(t(wasFavorite ? "Removed from your favorites" : "Saved to your favorites"));
  }

  function selectCategory(category) {
    setActiveCategory(category);
    setShowFavorites(false);
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const resultsLabel = showFavorites
    ? `${visibleProducts.length} ${t(visibleProducts.length === 1 ? "saved find" : "saved finds")}`
    : search.trim()
    ? `${visibleProducts.length} ${t(visibleProducts.length === 1 ? "find" : "finds")} ${t("for")} “${search.trim()}”`
    : activeCategory === "All"
      ? t("Our most-loved picks, all in one place.")
      : t("Thoughtful finds in {category}.", { category: t(activeCategory) });

  return (
    <>
      <Header
        activeCategory={activeCategory}
        categories={categories}
        itemCount={itemCount}
        favoriteCount={favorites.size}
        account={account}
        isDark={theme === "dark"}
        onAccountClick={() => setIsDashboardOpen((open) => !open)}
        onCategoryChange={selectCategory}
        onCartClick={() => setIsCartOpen(true)}
        onThemeToggle={toggleTheme}
        onWishlistClick={() => {
          setShowFavorites((current) => !current);
          document.getElementById("shop")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }}
        onSearchChange={setSearch}
        search={search}
      />

      <main>
        <Hero />

        <CategoryShowcase onCategorySelect={selectCategory} />

        <section id="shop" aria-labelledby="products-heading">
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                {t(showFavorites ? "Your collection" : "The Better Life edit")}
              </span>
              <h2 id="products-heading">
                {t(showFavorites ? "Saved for later." : "Little things, big joy.")}
              </h2>
              <p aria-live="polite">{resultsLabel}</p>
            </div>
            <label className="sort-control">
              {t("Sort by")}
              <select
                aria-label={t("Sort products")}
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="featured">{t("Featured")}</option>
                <option value="price-low">{t("Price: low to high")}</option>
                <option value="price-high">{t("Price: high to low")}</option>
                <option value="rating">{t("Top rated")}</option>
              </select>
            </label>
          </div>

          <div className="products-grid">
            {visibleProducts.length > 0 ? (
              visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite={favorites.has(product.id)}
                  onAddToCart={addToCart}
                  onFavoriteToggle={toggleFavorite}
                  onQuickView={setQuickViewProduct}
                />
              ))
            ) : (
              <div className="empty-state">
                <strong>{t(showFavorites ? "Nothing saved just yet." : "No finds just yet.")}</strong>
                {showFavorites
                  ? t("Tap the heart on a product to keep it here.")
                  : t("Try another search or explore a different category.")}
              </div>
            )}
          </div>
        </section>

        <section className="editorial-banner" aria-labelledby="editorial-title">
          <div className="editorial-copy">
            <span className="section-kicker">{t("A little more intentional")}</span>
            <h2 id="editorial-title">{t("Useful by nature. Lovely by design.")}</h2>
            <p>
              {t("Good finds should earn their place in your everyday. Explore thoughtful pieces made to feel right at home.")}
            </p>
            <button className="text-link" type="button" onClick={() => selectCategory("All")}>
              {t("Explore the collection")} <Icon name="arrow" size={16} />
            </button>
          </div>
          <img
            src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1100&q=85"
            alt={t("Calm, sunlit living space with natural textures")}
            loading="lazy"
          />
        </section>

        <Newsletter onSubscribe={() => setToast(t("You're on the list. Welcome to the good side!"))} />
      </main>

      <Footer categories={categories} onCategorySelect={selectCategory} />

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onCheckout={() => {
          setIsCartOpen(false);
          window.location.assign("/checkout");
        }}
        onClose={() => setIsCartOpen(false)}
        onQuantityChange={changeQuantity}
        onRemove={(productId) =>
          removeCartItem(productId)
        }
        subtotal={subtotal}
      />
      <div className={`toast${toast ? " visible" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
      {account && isDashboardOpen && (
        <section className="account-summary" aria-label={t("Your account")}>
          <div>
          <span className="eyebrow">{t(account.role)} {t("account")}</span>
            <strong>{account.name}</strong>
            <span>{account.email}</span>
            <button
              className="profile-edit-toggle"
              type="button"
              onClick={() => {
                setIsProfileEditing((editing) => !editing);
                setProfileError("");
                setProfileMessage("");
              }}
            >
              {t(isProfileEditing ? "Cancel profile edit" : "Edit profile")}
            </button>
            {isProfileEditing && (
              <form
                className="profile-edit-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  setProfileError("");
                  setProfileMessage("");
                  const formData = new FormData(event.currentTarget);
                  try {
                    const response = await fetch("/api/auth/profile", {
                      method: "PUT",
                      credentials: "include",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({
                        name: formData.get("name"),
                        email: formData.get("email"),
                      }),
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message || "Could not update your profile.");
                    setAccount(result.user);
                    setProfileMessage("Profile updated.");
                    setIsProfileEditing(false);
                  } catch (error) {
                    setProfileError(error.message || "Could not update your profile.");
                  }
                }}
              >
                <label>
                  {t("Full name")}
                  <input name="name" defaultValue={account.name} minLength="2" maxLength="100" required />
                </label>
                <label>
                  {t("Email address")}
                  <input name="email" type="email" defaultValue={account.email} required />
                </label>
                {profileError && <p className="profile-error" role="alert">{t(profileError)}</p>}
                {profileMessage && <p className="profile-success" role="status">{t(profileMessage)}</p>}
                <button type="submit">{t("Save profile")}</button>
              </form>
            )}
            <h2>{t(account.role === "admin" ? "Admin dashboard" : account.role === "seller" ? "Seller dashboard" : "Customer dashboard")}</h2>
            {account.role === "customer" && <p>{t("Your orders, delivery updates, and saved finds will appear here.")}</p>}
            {account.role === "seller" && <p>{t("Manage your shop and product listings. Seller tools are ready for setup.")}</p>}
            {account.role === "admin" && <p>{t("Manage customer and seller accounts. Store administration tools are ready for setup.")}</p>}
            {account.role === "customer" && (
              <div className="seller-upgrade">
                <span>{t("Want to sell on Better Life Zone?")}</span>
                <button
                  type="button"
                  disabled={isUpgradingSeller}
                  onClick={async () => {
                    setSellerUpgradeError("");
                    setIsUpgradingSeller(true);
                    try {
                      const response = await fetch("/api/auth/become-seller", {
                        method: "POST",
                        credentials: "include",
                      });
                      const result = await response.json();
                      if (!response.ok) throw new Error(result.message || "Could not enable your seller account.");
                      setAccount(result.user);
                      setToast("Your seller account is ready.");
                    } catch (error) {
                      setSellerUpgradeError(error.message || "Could not enable your seller account.");
                    } finally {
                      setIsUpgradingSeller(false);
                    }
                  }}
                >
                  {t(isUpgradingSeller ? "Setting up…" : "Become a seller")}
                </button>
                {sellerUpgradeError && <p className="profile-error" role="alert">{t(sellerUpgradeError)}</p>}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                const response = await fetch("/api/auth/logout", {
                  method: "POST",
                  credentials: "include",
                });
                if (!response.ok) throw new Error(t("Sign out request failed."));
                setAccount(null);
                setIsDashboardOpen(false);
                setToast(t("You have been signed out."));
              } catch (error) {
                console.error("Could not sign out:", error);
                setToast(t("Could not sign out. Please try again."));
              }
            }}
          >
            Sign out
          </button>
        </section>
      )}
      {quickViewProduct && (
        <QuickViewDialog
          product={quickViewProduct}
          onAddToCart={addToCart}
          onClose={closeQuickView}
        />
      )}
    </>
  );
}
