import { formatPrice, getProductImage } from "../data/products.js";
import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";

export default function CartDrawer({
  isOpen,
  items,
  onCheckout,
  onClose,
  onQuantityChange,
  onRemove,
  subtotal,
}) {
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);

  return (
    <>
      <button
        className={`drawer-backdrop${isOpen ? " open" : ""}`}
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-label={t("Close shopping bag")}
        onClick={onClose}
      />
      <aside
        className={`cart-drawer${isOpen ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={t("Shopping bag")}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className="drawer-header">
          <h2>
            {t("Your bag")}{itemCount > 0 && <span> ({itemCount})</span>}
          </h2>
          <button
            className="close-drawer"
            type="button"
            aria-label={t("Close shopping bag")}
            onClick={onClose}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="cart-items">
          {items.length === 0 ? (
            <div className="cart-empty">
              <Icon name="bag" size={35} />
              <p>
                {t("Your bag is taking a little breather.")}
                <br />
                {t("Find something that makes your day.")}
              </p>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div className="cart-row" key={product.id}>
                <img src={getProductImage(product.image, 180)} alt="" />
                <div>
                  <div className="cart-item-name">{t(product.name)}</div>
                  <div className="cart-item-price">
                    {formatPrice(product.price * quantity, numberLocale)}
                  </div>
                  <div className="quantity-control">
                    <button
                      type="button"
                      aria-label={t("Decrease {name} quantity", { name: t(product.name) })}
                      onClick={() => onQuantityChange(product.id, -1)}
                    >
                      <Icon name="minus" size={13} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      aria-label={t("Increase {name} quantity", { name: t(product.name) })}
                      onClick={() => onQuantityChange(product.id, 1)}
                    >
                      <Icon name="plus" size={13} />
                    </button>
                  </div>
                </div>
                <button
                  className="remove-button"
                  type="button"
                  aria-label={t("Remove {name}", { name: t(product.name) })}
                  onClick={() => onRemove(product.id)}
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cart-footer">
          <div className="subtotal">
            <span>{t("Subtotal")}</span>
            <span>{formatPrice(subtotal, numberLocale)}</span>
          </div>
          <div className="shipping-note">
            {subtotal >= 5000
              ? t("You've unlocked free shipping. Nice one!")
              : t("You're {amount} away from free shipping.", { amount: formatPrice(5000 - subtotal, numberLocale) })}
          </div>
          <button
            className="checkout-button"
            type="button"
            disabled={items.length === 0}
            onClick={onCheckout}
          >
            {t("Continue to checkout")}
          </button>
        </div>
      </aside>
    </>
  );
}
