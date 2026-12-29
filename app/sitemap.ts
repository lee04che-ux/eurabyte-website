import type { MetadataRoute } from "next";
import { products } from "@/lib/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/products", "/pricing", "/contact", "/privacy",
    ...products.map(product => "/products/" + product.slug)];
  return paths.map(path => ({ url: "https://eurabyte.com" + path }));
}
