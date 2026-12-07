"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "../data/products.js";
import { useLanguage } from "./LanguageProvider";
import LanguageToggle from "./LanguageToggle";

export default function PaymentHistoryPage() {
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/payments/history", { credentials: "include" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load payment history.");
        setPayments(data.payments);
      })
      .catch((historyError) => setError(historyError.message));
  }, []);

  return (
    <main className="payments-page">
      <div className="payments-heading">
        <LanguageToggle className="standalone-language-toggle" />
        <span className="eyebrow">{t("Your account")}</span>
        <h1>{t("Payment history")}</h1>
      </div>
      {error && <p className="checkout-error">{t(error)}</p>}
      <div className="payments-table-wrap">
        <table className="payments-table">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Order")}</th><th>{t("Method")}</th><th>{t("Amount")}</th><th>{t("Date")}</th><th>{t("Status")}</th></tr></thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td data-label={t("Transaction")}>{payment.transactionId || t("Awaiting gateway")}</td>
                <td data-label={t("Order")}>{payment.orderId}</td>
                <td data-label={t("Method")}>{t(payment.paymentMethod)}</td>
                <td data-label={t("Amount")}>{formatPrice(payment.amount, numberLocale)}</td>
                <td data-label={t("Date")}>{new Date(payment.createdAt).toLocaleString(language === "bn" ? "bn-BD" : "en-BD")}</td>
                <td data-label={t("Status")}><span className={`status-chip status-${payment.paymentStatus.toLowerCase().replaceAll(" ", "-")}`}>{t(payment.paymentStatus)}</span></td>
              </tr>
            ))}
            {payments.length === 0 && !error && <tr><td colSpan="6">{t("No transactions yet.")}</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
