import { useLanguage } from "./LanguageProvider";

export default function Newsletter({ onSubscribe }) {
  const { t } = useLanguage();

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    onSubscribe();
    form.reset();
  }

  return (
    <section className="newsletter" aria-labelledby="newsletter-title">
      <div>
        <h2 id="newsletter-title">{t("A little joy in your inbox.")}</h2>
        <p>
          {t("First dibs on new finds, feel-good notes, and 10% off your first order.")}
        </p>
      </div>
      <form className="newsletter-form" onSubmit={handleSubmit}>
        <input
          type="email"
          name="email"
          placeholder={t("Your email address")}
          aria-label={t("Your email address")}
          autoComplete="email"
          required
        />
        <button type="submit">{t("Count me in")}</button>
      </form>
    </section>
  );
}
