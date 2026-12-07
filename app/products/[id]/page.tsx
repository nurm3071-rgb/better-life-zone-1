import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetails from "@/components/ProductDetails";
import { products } from "@/data/products.js";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

function findProduct(id: string) {
  return products.find((product) => String(product.id) === id);
}

export function generateStaticParams() {
  return products.map((product) => ({ id: String(product.id) }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = findProduct(id);
  if (!product) return { title: "Product not found | Better Life Zone" };

  return {
    title: `${product.name} | Better Life Zone`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = findProduct(id);
  if (!product) notFound();

  return <ProductDetails product={product} />;
}
