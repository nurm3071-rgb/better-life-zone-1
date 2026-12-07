"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { categories, formatPrice, products, getProductImage } from "../data/products.js";
import { useCartStore } from "../lib/cart-store";
import Footer from "./Footer.jsx";
import Icon from "./Icons.jsx";
import ProductHeader from "./ProductHeader";
import { useLanguage } from "./LanguageProvider";

export default function ProductDetails({ product }) {
  const [quantity, setQuantity] = useState(1);
  const [isZoomed, setIsZoomed] = useState(false);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const reduceMotion = useReducedMotion();
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";
  const relatedProducts = useMemo(() => {
    const related = products.filter(
      (item) => item.category === product.category && item.id !== product.id,
    );
    return (related.length ? related : products.filter((item) => item.id !== product.id))
      .slice(0, 4);
  }, [product.category, product.id]);

  useEffect(() => {
    if (!isZoomed) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") setIsZoomed(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isZoomed]);

  function addToBag() {
    addItem(product, quantity);
    setAdded(true);
  }

  return (
    <>
      <ProductHeader />
      <main className="product-detail-page">
        <nav className="breadcrumbs" aria-label={t("Breadcrumb")}>
          <Link href="/">{t("Home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/?category=${encodeURIComponent(product.category)}#shop`}>
            {t(product.category)}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t(product.name)}</span>
        </nav>

        <section className="product-detail-layout" aria-labelledby="product-name">
          <motion.button
            className="product-detail-image-button"
            type="button"
            onClick={() => setIsZoomed(true)}
            aria-label={t("View larger image of {name}", { name: t(product.name) })}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <img src={getProductImage(product.image, 1200)} alt={t(product.name)} />
            <span className="image-zoom-hint"><Icon name="search" size={14} /> {t("View larger")}</span>
          </motion.button>

          <motion.div
            className="product-detail-copy"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.06 }}
          >
            <div className="product-detail-kicker">
              <span className="section-kicker">{t(product.category)}</span>
              {product.badge && <span className="product-detail-badge">{t(product.badge)}</span>}
            </div>
            <h1 id="product-name">{t(product.name)}</h1>
            <div className="detail-rating">
              <span className="stars" aria-hidden="true">★★★★★</span>
              <span>{product.rating} · {product.reviews} {t("reviews")}</span>
            </div>
            <div className="detail-price-row">
              <span className="detail-price">{formatPrice(product.price, numberLocale)}</span>
              {product.oldPrice && (
                <>
                  <span className="old-price">{formatPrice(product.oldPrice, numberLocale)}</span>
                  <span className="discount-label">
                    {t("Save {amount}", { amount: formatPrice(product.oldPrice - product.price, numberLocale) })}
                  </span>
                </>
              )}
            </div>
            <p className="product-detail-description">{t(product.description)}</p>

            <div className="detail-quantity">
              <span>{t("Quantity")}</span>
              <div className="quantity-control">
                <button
                  type="button"
                  aria-label={t("Decrease quantity")}
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  <Icon name="minus" size={14} />
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  aria-label={t("Increase quantity")}
                  onClick={() => setQuantity((value) => value + 1)}
                >
                  <Icon name="plus" size={14} />
                </button>
              </div>
            </div>

            <div className="detail-actions">
              <button className="primary-button detail-add-button" type="button" onClick={addToBag}>
                <Icon name="bag" size={17} />
                {t(added ? "Add another to bag" : "Add to bag")}
              </button>
              {added && (
                <Link className="secondary-button" href="/?openBag=1">
                  {t("View bag")}
                </Link>
              )}
            </div>
            <p className="detail-note">
              <Icon name="shield" size={16} />
              {t("Secure checkout and delivery details are shown in your bag.")}
            </p>
            <div className="detail-highlights">
              <span><Icon name="check" size={16} /> {t("Thoughtfully selected")}</span>
              <span><Icon name="refresh" size={16} /> {t("Easy returns policy")}</span>
            </div>
          </motion.div>
        </section>

        <section className="product-information" aria-label={t("Product information")}>
          <div className="product-info-tabs" aria-label={t("Product details sections")}>
            <a href="#description">{t("Description")}</a>
            <a href="#specifications">{t("Details")}</a>
            <a href="#reviews">{t("Reviews")}</a>
          </div>
          <div className="product-information-grid">
            <article id="description">
              <span className="section-kicker">{t("Made for everyday")}</span>
              <h2>{t("A thoughtful little upgrade.")}</h2>
              <p>{t(product.description)}</p>
            </article>
            <article id="specifications">
              <span className="section-kicker">{t("At a glance")}</span>
              <h2>{t("Product details")}</h2>
              <dl className="product-spec-list">
                <div><dt>{t("Collection")}</dt><dd>{t(product.category)}</dd></div>
                <div><dt>{t("Product")}</dt><dd>{t(product.name)}</dd></div>
                <div><dt>{t("Customer rating")}</dt><dd>{product.rating} {t("out of 5")}</dd></div>
              </dl>
            </article>
            <article id="reviews">
              <span className="section-kicker">{t("Customer feedback")}</span>
              <h2>{product.rating} {t("out of 5")}</h2>
              <p>
                {t("Based on {count} product ratings in this sample catalog.", { count: product.reviews })}
              </p>
            </article>
          </div>
        </section>

        <section className="related-products" aria-labelledby="related-products-title">
          <div className="section-heading">
            <div>
              <span className="section-kicker">{t("A few more good finds")}</span>
              <h2 id="related-products-title">{t("You may also like.")}</h2>
            </div>
            <Link className="text-link" href="/#shop">{t("Shop all")} <Icon name="arrow" size={16} /></Link>
          </div>
          <div className="related-product-grid">
            {relatedProducts.map((item) => (
              <Link className="related-product-card" href={`/products/${item.id}`} key={item.id}>
                <img src={getProductImage(item.image, 480)} alt="" loading="lazy" />
                <span>{t(item.category)}</span>
                <strong>{t(item.name)}</strong>
                <span className="related-price">{formatPrice(item.price, numberLocale)}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer
        categories={categories}
        onCategorySelect={(category) => {
          window.location.href = `/?category=${encodeURIComponent(category)}#shop`;
        }}
      />
      {isZoomed && (
        <div
          className="image-zoom-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t("{name} image", { name: t(product.name) })}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsZoomed(false);
          }}
        >
          <button
            className="image-zoom-close"
            type="button"
            aria-label={t("Close image")}
            onClick={() => setIsZoomed(false)}
          >
            <Icon name="close" size={20} />
          </button>
          <img src={getProductImage(product.image, 1600)} alt={t(product.name)} />
        </div>
      )}
    </>
  );
}
