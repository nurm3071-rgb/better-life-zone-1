import Icon from "./Icons.jsx";
import { useLanguage } from "./LanguageProvider";

export default function Footer({ categories, onCategorySelect }) {
  const shopCategories = categories.filter((category) => category.value !== "All");
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <a className="brand" href="#" aria-label={t("Better Life Zone home")}>
            <span className="brand-mark"><Icon name="leaf" size={20} /></span>
            <span className="brand-name">
              better life zone
              <span>{t("GOOD FINDS. GOOD FEELING.")}</span>
            </span>
          </a>
          <p>{t("Thoughtful finds for a little more good in your everyday.")}</p>
        </div>
        <nav className="footer-category-links" aria-label={t("Shop collections")}>
          <strong>{t("Explore")}</strong>
          {shopCategories.map((category) => (
            <button
              type="button"
              key={category.value}
              onClick={() => onCategorySelect(category.value)}
            >
              {t(category.label)}
            </button>
          ))}
        </nav>
        <div className="footer-note">
          <span className="section-kicker">{t("Our point of view")}</span>
          <p>{t("Good design. Everyday usefulness. A feeling that lasts.")}</p>
          <span className="footer-signoff">
            <Icon name="sparkles" size={16} />
            {t("Made for your everyday")}
          </span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Better Life Zone.</span>
        <span>{t("Thoughtful finds. A little more good.")}</span>
      </div>
    </footer>
  );
}
