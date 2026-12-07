"use client";

import { useEffect, useMemo, useState } from "react";
import { formatPrice } from "../data/products.js";
import { useCartStore } from "../lib/cart-store";
import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";
import LanguageToggle from "./LanguageToggle";

const methods = [
  { value: "Cash on Delivery", label: "Cash on Delivery", logo: "COD", note: "Pay when delivered" },
  { value: "bKash", label: "bKash", logo: "b", note: "Mobile financial service" },
  { value: "Nagad", label: "Nagad", logo: "N", note: "Mobile financial service" },
  { value: "Visa", label: "Visa", logo: "VISA", note: "Visa debit or credit" },
  { value: "Mastercard", label: "Mastercard", logo: "MC", note: "Mastercard debit or credit" },
];

export default function CheckoutPage() {
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const [method, setMethod] = useState("bKash");
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const totals = useMemo(() => {
    const product = items.reduce(
      (sum, { product: entry, quantity }) => sum + entry.price * quantity,
      0,
    );
    const delivery = product >= 5000 || product === 0 ? 0 : 500;
    return { product, delivery, discount: 0, payable: product + delivery };
  }, [items]);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4000);

    fetch("/api/auth/me", {
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.ok) setAccount((await response.json()).user);
      })
      .catch((fetchError) => {
        if (fetchError.name !== "AbortError") {
          console.error("Could not restore the checkout account:", fetchError);
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        setLoading(false);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  async function payNow() {
    setError("");
    if (!account) {
      window.location.assign("/?account=1");
      return;
    }
    if (items.length === 0) {
      setError("Your bag is empty.");
      return;
    }
    setSubmitting(true);
    try {
      const idempotencyKey = sessionStorage.getItem("blz-checkout-key") ||
        `checkout-${crypto.randomUUID()}`;
      sessionStorage.setItem("blz-checkout-key", idempotencyKey);
      const createResponse = await fetch("/api/payments/create", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          paymentMethod: method,
          items: items.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
          })),
        }),
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created.message || "Could not create the order.");

      if (method === "Cash on Delivery") {
        sessionStorage.removeItem("blz-checkout-key");
        clearCart?.();
        window.location.assign(`/checkout/result?status=cod&orderId=${created.order.orderNumber}`);
        return;
      }

      const gatewayResponse = await fetch("/api/payments/sslcommerz/init", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderId: created.order.id }),
      });
      const gateway = await gatewayResponse.json();
      if (!gatewayResponse.ok) throw new Error(gateway.message || "Could not start SSLCommerz.");
      sessionStorage.removeItem("blz-checkout-key");
      window.location.assign(gateway.gatewayPageUrl);
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Payment could not be started.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="checkout-page"><p className="checkout-loading">{t("Preparing secure checkout…")}</p></main>;
  }

  return (
    <main className="checkout-page">
      <div className="checkout-shell">
        <section className="checkout-panel">
          <a
            className="checkout-close"
            href="/"
            aria-label={t("Close checkout and return to shop")}
            title={t("Close checkout")}
          >
            <Icon name="close" size={20} />
          </a>
          <LanguageToggle className="checkout-language-toggle" />
          <a className="checkout-brand" href="/" aria-label={t("Better Life Zone home")}>
            <span className="brand-mark"><Icon name="leaf" size={20} /></span>
            <span>better life zone</span>
          </a>
          <div className="checkout-heading">
            <span className="eyebrow">{t("Secure checkout")}</span>
            <h1>{t("Choose how to pay")}</h1>
            <p>{t("Card details are never collected or stored on this website.")}</p>
          </div>

          {!account && (
            <div className="checkout-account-alert">
              <span>{t("Sign in to place an order.")}</span>
              <a href="/?account=1">{t("Sign in")}</a>
            </div>
          )}

          <div className="payment-method-grid" role="radiogroup" aria-label={t("Payment method")}>
            {methods.map((entry) => (
              <button
                type="button"
                role="radio"
                aria-checked={method === entry.value}
                className={`payment-method ${method === entry.value ? "selected" : ""}`}
                key={entry.value}
                onClick={() => setMethod(entry.value)}
              >
                <span className={`payment-logo logo-${entry.value.toLowerCase().replaceAll(" ", "-")}`}>{entry.logo}</span>
                <span>
                  <strong>{t(entry.label)}</strong>
                  <small>{t(entry.note)}</small>
                </span>
                <span className="payment-radio">{method === entry.value ? "✓" : ""}</span>
              </button>
            ))}
          </div>
        </section>

        <aside className="checkout-summary">
          <h2>{t("Order summary")}</h2>
          <div className="checkout-items">
            {items.map(({ product, quantity }) => (
              <div className="checkout-item" key={product.id}>
                <span><strong>{quantity}×</strong> {t(product.name)}</span>
                <b>{formatPrice(product.price * quantity, numberLocale)}</b>
              </div>
            ))}
            {items.length === 0 && <p>{t("Your bag is empty.")}</p>}
          </div>
          <dl className="checkout-totals">
            <div><dt>{t("Product total")}</dt><dd>{formatPrice(totals.product, numberLocale)}</dd></div>
            <div><dt>{t("Delivery charge")}</dt><dd>{formatPrice(totals.delivery, numberLocale)}</dd></div>
            <div><dt>{t("Discount")}</dt><dd>−{formatPrice(totals.discount, numberLocale)}</dd></div>
            <div className="payable"><dt>{t("Final payable")}</dt><dd>{formatPrice(totals.payable, numberLocale)}</dd></div>
          </dl>
          <div className="selected-payment"><span>{t("Selected method")}</span><strong>{t(method)}</strong></div>
          {error && <p className="checkout-error" role="alert">{t(error)}</p>}
          <button className="checkout-primary" type="button" onClick={payNow} disabled={submitting || items.length === 0}>
            {t(submitting ? "Preparing secure payment…" : method === "Cash on Delivery" ? "Place COD order" : "Pay now")}
          </button>
          <p className="checkout-security"><Icon name="shield" size={15} /> {t("Secure, encrypted gateway checkout")}</p>
        </aside>
      </div>
    </main>
  );
}
