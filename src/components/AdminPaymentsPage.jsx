"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "../data/products.js";
import { useLanguage } from "./LanguageProvider";
import LanguageToggle from "./LanguageToggle";

export default function AdminPaymentsPage() {
  const { language, t } = useLanguage();
  const numberLocale = language === "bn" ? "bn-BD" : "en-BD";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [refunding, setRefunding] = useState("");

  async function load() {
    setError("");
    try {
      const response = await fetch("/api/admin/payments", { credentials: "include" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load payments.");
      setData(result);
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function refund(payment) {
    const amount = window.prompt(
      t("Refund amount for {id}. Maximum {amount}.", {
        id: payment.transactionId,
        amount: formatPrice(payment.amount, numberLocale),
      }),
      String(payment.amount),
    );
    if (!amount) return;
    const reason = window.prompt(t("Refund reason"), t("Customer requested refund")) || t("Administrative refund");
    setRefunding(payment.id);
    try {
      const response = await fetch("/api/admin/payments/refund", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ paymentId: payment.id, amount: Number(amount), reason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Refund failed.");
      await load();
    } catch (refundError) {
      setError(refundError.message);
    } finally {
      setRefunding("");
    }
  }

  return (
    <main className="payments-page admin-payments-page">
      <div className="payments-heading">
        <LanguageToggle className="standalone-language-toggle" />
        <span className="eyebrow">{t("Administration")}</span>
        <h1>{t("Payment management")}</h1>
      </div>
      {error && <p className="checkout-error">{t(error)}</p>}
      {data && (
        <>
          <section className="payment-kpis">
            <article><span>{t("Paid amount")}</span><strong>{formatPrice(data.summary.totalAmount, numberLocale)}</strong></article>
            <article><span>{t("Successful")}</span><strong>{data.summary.paidCount}</strong></article>
            <article><span>{t("Pending / processing")}</span><strong>{data.summary.pendingCount}</strong></article>
            <article><span>{t("Failed / cancelled")}</span><strong>{data.summary.failedCount}</strong></article>
          </section>
          <div className="payments-table-wrap">
            <table className="payments-table">
              <thead><tr><th>{t("Customer")}</th><th>{t("Order")}</th><th>{t("Transaction")}</th><th>{t("Gateway")}</th><th>{t("Method")}</th><th>{t("Amount")}</th><th>{t("Status")}</th><th>{t("Date")}</th><th>{t("Action")}</th></tr></thead>
              <tbody>
                {data.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td data-label={t("Customer")}>{payment.customer?.name}<small>{payment.customer?.email}</small></td>
                    <td data-label={t("Order")}>{payment.orderId}</td>
                    <td data-label={t("Transaction")}>{payment.transactionId || "—"}</td>
                    <td data-label={t("Gateway")}>{payment.gateway}</td>
                    <td data-label={t("Method")}>{t(payment.paymentMethod)}</td>
                    <td data-label={t("Amount")}>{formatPrice(payment.amount, numberLocale)}</td>
                    <td data-label={t("Status")}><span className={`status-chip status-${payment.paymentStatus.toLowerCase().replaceAll(" ", "-")}`}>{t(payment.paymentStatus)}</span></td>
                    <td data-label={t("Date")}>{new Date(payment.createdAt).toLocaleString(language === "bn" ? "bn-BD" : "en-BD")}</td>
                    <td data-label={t("Action")}>
                      {payment.paymentStatus === "Paid" && (
                        <button className="refund-button" type="button" disabled={refunding === payment.id} onClick={() => refund(payment)}>
                          {t(refunding === payment.id ? "Working…" : "Refund")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
