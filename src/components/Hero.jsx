import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";

const benefits = [
  { icon: "truck", label: "Free shipping over ৳5,000" },
  { icon: "refresh", label: "30-day easy returns" },
  { icon: "star", label: "Good stuff, handpicked" },
  { icon: "heart", label: "Made for real life" },
];

export default function Hero() {
  const { t } = useLanguage();

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow">{t("A brighter kind of everyday")}</div>
          <h1 id="hero-title">{t("Make room for good things.")}</h1>
          <p>
            {t("Useful little upgrades, feel-good favorites, and thoughtful finds for wherever life takes you.")}
          </p>
          <a className="primary-button" href="#shop">
            {t("Find your favorites")} <Icon name="arrow" size={15} />
          </a>
        </div>
        <img
          className="hero-image"
          src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85"
          alt={t("Warm, sunlit living room with thoughtful home details")}
        />
        <span className="hero-note">{t("A little more you, in every corner.")}</span>
      </section>

      <section className="benefits" aria-label={t("Shopping benefits")}>
        {benefits.map((benefit) => (
          <div className="benefit" key={benefit.label}>
            <Icon name={benefit.icon} size={18} />
            <span>{t(benefit.label)}</span>
          </div>
        ))}
      </section>
    </>
  );
}
