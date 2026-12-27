import type {Metadata} from "next";
import OrderFlow from "@/components/OrderFlow";
export const metadata:Metadata={title:"OrderFlow workspace",robots:{index:false,follow:false}};
export default function Page(){return <OrderFlow/>}
