import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { formatPrice, getProductImage } from "../data/products.js";
import Icon from "./Icons.jsx";
import { Button } from "./ui/Button";
import { useLanguage } from "./LanguageProvider";

export default function QuickViewDialog({ product, onAddToCart, onClose }) {
  const closeButton = useRef(null);
  const reduceMotion = useReducedMotion();
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";

  useEffect(() => {
    closeButton.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!product) return null;

  return (
    <div
      className="quick-view-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        className="quick-view-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <button
          ref={closeButton}
          className="quick-view-close"
          type="button"
          aria-label={t("Close quick view")}
          onClick={onClose}
        >
          <Icon name="close" size={19} />
        </button>
        <img
          className="quick-view-image"
          src={getProductImage(product.image, 900)}
          alt={t(product.name)}
        />
        <div className="quick-view-copy">
          <span className="section-kicker">{t(product.category)}</span>
          <h2 id="quick-view-title">{t(product.name)}</h2>
          <div className="rating" aria-label={`${product.rating} ${t("out of 5 stars")}`}>
            <span className="stars" aria-hidden="true">★★★★★</span>
            <span>{product.rating} · {product.reviews} {t("reviews")}</span>
          </div>
          <div className="quick-view-price">
            {formatPrice(product.price, numberLocale)}
            {product.oldPrice && (
              <>
                <span className="old-price">{formatPrice(product.oldPrice, numberLocale)}</span>
                <span className="discount-label">
                  {Math.round((1 - product.price / product.oldPrice) * 100)}% {t("off")}
                </span>
              </>
            )}
          </div>
          <p>
            {t("A thoughtful everyday find, selected to bring a little more good to your routine.")}
          </p>
          <Button
            variant="primary"
            className="primary-button quick-view-add"
            type="button"
            onClick={() => {
              onAddToCart(product);
              onClose();
            }}
          >
            {t("Add to bag")} <Icon name="arrow" size={16} />
          </Button>
        </div>
      </motion.section>
    </div>
  );
}
