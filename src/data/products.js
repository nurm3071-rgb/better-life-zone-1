export const products = [
  {
    id: 1,
    name: "Cloud Nine Ceramic Mug",
    category: "Kitchen",
    price: 2400,
    oldPrice: 3000,
    rating: 4.9,
    reviews: 128,
    badge: "Bestseller",
    image: "photo-1514228742587-6b1558fcca3d",
    description:
      "A softly sculpted ceramic mug for slow mornings, afternoon tea, and the small pauses that make a day feel better.",
  },
  {
    id: 2,
    name: "Sunday Morning Candle",
    category: "Home",
    price: 3200,
    rating: 4.8,
    reviews: 96,
    badge: "Made with care",
    image: "photo-1603006905003-be475563bc59",
    description:
      "A warm, considered accent for evenings in and unhurried moments at home.",
  },
  {
    id: 3,
    name: "The Everyday Tote",
    category: "Style",
    price: 3800,
    oldPrice: 4500,
    rating: 4.9,
    reviews: 214,
    badge: "Community fave",
    image: "photo-1590874103328-eac38a683ce7",
    description:
      "An easy everyday carryall with a relaxed look that moves from errands to weekend plans.",
  },
  {
    id: 4,
    name: "Little Rituals Face Roller",
    category: "Wellness",
    price: 2800,
    rating: 4.7,
    reviews: 84,
    badge: "Feel-good find",
    image: "photo-1611930022073-b7a4ba5fcccd",
    description:
      "A simple addition to a wind-down ritual and a thoughtful moment of care in your day.",
  },
  {
    id: 5,
    name: "Pocket-Sized Power Bank",
    category: "Tech",
    price: 4200,
    rating: 4.8,
    reviews: 167,
    badge: "Travel ready",
    image: "photo-1609091839311-d5365f9ff1c5",
    description:
      "A compact power companion for commutes, travel days, and keeping your essentials close.",
  },
  {
    id: 6,
    name: "Soft Landing Throw Blanket",
    category: "Home",
    price: 5600,
    oldPrice: 6800,
    rating: 4.9,
    reviews: 143,
    badge: "A little luxe",
    image: "photo-1600210492486-724fe5c67fb0",
    description:
      "A cozy layer for reading corners, cool evenings, and making your favorite space feel complete.",
  },
  {
    id: 7,
    name: "Take It Outside Bottle",
    category: "Outdoors",
    price: 2900,
    rating: 4.8,
    reviews: 102,
    badge: "On the go",
    image: "photo-1602143407151-7111542de6e8",
    description:
      "A practical everyday bottle that is ready to come along for your next little adventure.",
  },
  {
    id: 8,
    name: "Golden Hour Reading Light",
    category: "Tech",
    price: 3400,
    rating: 4.6,
    reviews: 71,
    badge: "Cozy pick",
    image: "photo-1507473885765-e6ed057f782c",
    description:
      "A focused pool of light for late-night pages, a bedside table, or a favorite reading nook.",
  },
];

export function formatPrice(amount, locale = "en-BD") {
  return `৳${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export const categories = [
  { label: "Shop all", value: "All" },
  { label: "Home & living", value: "Home" },
  { label: "Wellness", value: "Wellness" },
  { label: "Everyday tech", value: "Tech" },
  { label: "Style", value: "Style" },
  { label: "Outdoors", value: "Outdoors" },
  { label: "Kitchen", value: "Kitchen" },
];

export function getProductImage(image, width = 600) {
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=80`;
}
