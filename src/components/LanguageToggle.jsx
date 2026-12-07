"use client";

import { useLanguage } from "./LanguageProvider";

export default function LanguageToggle({ className = "" }) {
  const { language, t, toggleLanguage } = useLanguage();
  const switchLabel = language === "en"
    ? t("Switch language to Bangla")
    : t("Switch language to English");

  return (
    <button
      className={className}
      type="button"
      onClick={toggleLanguage}
      aria-label={switchLabel}
      title={switchLabel}
    >
      {language === "en" ? "বাংলা" : "English"}
    </button>
  );
}
