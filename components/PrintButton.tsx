"use client";
import {Printer} from "lucide-react";
export default function PrintButton({className,label="Print / save as PDF"}:{className?:string;label?:string}){
 return <button type="button" data-no-print className={className} onClick={()=>window.print()}><Printer size={16}/>{label}</button>;
}
