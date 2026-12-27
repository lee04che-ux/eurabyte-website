import type { Product } from "@/lib/products";

export default function ProductArt({slug,className,priority=false}:{slug:Product["slug"];className?:string;priority?:boolean}){
  return <img src={"/images/products/"+slug+".webp"} alt="" aria-hidden="true" className={className} width={720} height={318} loading={priority?"eager":"lazy"} decoding="async" />;
}
