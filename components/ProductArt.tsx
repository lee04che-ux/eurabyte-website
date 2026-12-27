import type { Product } from "@/lib/products";
export default function ProductArt({slug,className,priority=false}:{slug:Product["slug"];className?:string;priority?:boolean}){
 return <img src={"/images/product-workflows/"+slug+".webp"} alt="" aria-hidden="true" className={className} width={900} height={420} loading={priority?"eager":"lazy"} decoding="async" />;
}
