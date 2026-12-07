import { motion, useReducedMotion } from "framer-motion";
import { getProductImage } from "../data/products.js";
import { useLanguage } from "./LanguageProvider";

const collections = [
  {
    name: "Home & living",
    category: "Home",
    description: "Make your space feel more like you.",
    image: "photo-1600210492486-724fe5c67fb0",
  },
  {
    name: "Wellness",
    category: "Wellness",
    description: "Small rituals, softer days.",
    image: "photo-1611930022073-b7a4ba5fcccd",
  },
  {
    name: "Everyday tech",
    category: "Tech",
    description: "Useful upgrades for life on the go.",
    image: "photo-1507473885765-e6ed057f782c",
  },
  {
    name: "Style",
    category: "Style",
    description: "Thoughtful details, worn your way.",
    image: "photo-1590874103328-eac38a683ce7",
  },
];

export default function CategoryShowcase({ onCategorySelect }) {
  const reduceMotion = useReducedMotion();
  const { t } = useLanguage();

  return (
    <section className="category-showcase" aria-labelledby="collections-heading">
      <div className="section-heading">
        <div>
          <span className="section-kicker">{t("A considered collection")}</span>
          <h2 id="collections-heading">{t("Find your kind of good.")}</h2>
        </div>
        <p>{t("Everyday essentials, chosen with a little more care.")}</p>
      </div>
      <div className="category-grid">
        {collections.map((collection, index) => (
          <motion.button
            className="category-card"
            type="button"
            key={collection.category}
            onClick={() => onCategorySelect(collection.category)}
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={reduceMotion ? undefined : { y: -4 }}
            transition={{ duration: 0.35, delay: index * 0.06 }}
          >
            <img src={getProductImage(collection.image, 640)} alt="" loading="lazy" />
            <span className="category-card-shade" />
            <span className="category-card-copy">
              <span>{t(collection.name)}</span>
              <small>{t(collection.description)}</small>
            </span>
            <span className="category-card-arrow" aria-hidden="true">↗</span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
