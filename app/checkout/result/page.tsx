"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import LanguageToggle from "@/components/LanguageToggle";

function PaymentResultContent() {
  const { t } = useLanguage();
  const params = useSearchParams();
  const status = params.get("status");
  const orderId = params.get("orderId");
  const transactionId = params.get("transactionId");
  const success = status === "success";
  const cod = status === "cod";
  const resultClass = success ? "success" : cod ? "success" : status === "cancelled" ? "cancelled" : "failed";

  return (
    <main className="payment-result-page">
      <section className={`payment-result-card ${resultClass}`}>
        <LanguageToggle className="standalone-language-toggle" />
        <span className="payment-result-icon">{success || cod ? "✓" : status === "cancelled" ? "−" : "!"}</span>
        <h1>{t(success ? "Payment confirmed" : cod ? "COD order placed" : status === "cancelled" ? "Payment cancelled" : "Payment unsuccessful")}</h1>
        <p>
          {t(success
            ? "Your payment was independently verified by the server."
            : cod
            ? "Your order is pending confirmation. Payment will be collected at delivery."
            : "No successful payment has been confirmed. You can review or retry checkout.")}
        </p>
        {orderId && <div><span>{t("Order")}</span><strong>{orderId}</strong></div>}
        {transactionId && <div><span>{t("Transaction")}</span><strong>{transactionId}</strong></div>}
        <div className="payment-result-actions">
          <a className="checkout-primary" href="/payments/history">{t("Payment history")}</a>
          <a className="checkout-secondary" href="/">{t("Continue shopping")}</a>
        </div>
      </section>
    </main>
  );
}

function PaymentResultFallback() {
  const { t } = useLanguage();
  return <main className="payment-result-page"><p>{t("Loading payment result…")}</p></main>;
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResultContent />
    </Suspense>
  );
}
