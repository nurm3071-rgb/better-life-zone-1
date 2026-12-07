import { motion, useReducedMotion } from "framer-motion";
import { formatPrice, getProductImage } from "../data/products.js";
import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";

export default function ProductCard({
  isFavorite,
  onAddToCart,
  onFavoriteToggle,
  onQuickView,
  product,
}) {
  const reduceMotion = useReducedMotion();
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";

  return (
    <motion.article
      className="product-card"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.28 }}
    >
      <div className="product-image-wrap">
        <a
          className="product-detail-link"
          href={`/products/${product.id}`}
          aria-label={t("View {name} details", { name: t(product.name) })}
        >
          <img
            className="product-image"
            src={getProductImage(product.image)}
            alt={t(product.name)}
            loading="lazy"
          />
        </a>
        {product.badge && <span className="product-badge">{t(product.badge)}</span>}
        {product.oldPrice && (
          <span className="discount-label product-discount">
            {Math.round((1 - product.price / product.oldPrice) * 100)}% {t("off")}
          </span>
        )}
        <button
          className={`favorite-button${isFavorite ? " saved" : ""}`}
          type="button"
          aria-label={t(
            isFavorite ? "Remove {name} from favorites" : "Save {name} to favorites",
            { name: t(product.name) },
          )}
          aria-pressed={isFavorite}
          onClick={() => onFavoriteToggle(product)}
        >
          <Icon name="heart" size={16} />
        </button>
        <button
          className="quick-view-button"
          type="button"
          onClick={() => onQuickView(product)}
        >
          {t("Quick view")}
        </button>
      </div>
      <div className="product-info">
        <div className="product-category">{t(product.category)}</div>
        <h3 className="product-title">
          <a href={`/products/${product.id}`}>{t(product.name)}</a>
        </h3>
        <div className="rating" aria-label={`${product.rating} ${t("out of 5 stars")}`}>
          <span className="stars" aria-hidden="true">★★★★★</span>
          <span>
            {product.rating} ({product.reviews})
          </span>
        </div>
        <div className="product-bottom">
          <div className="price">
            {formatPrice(product.price, numberLocale)}
            {product.oldPrice && (
              <span className="old-price">{formatPrice(product.oldPrice, numberLocale)}</span>
            )}
          </div>
          <button
            className="add-button"
            type="button"
            aria-label={t("Add {name} to bag", { name: t(product.name) })}
            onClick={() => onAddToCart(product)}
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
