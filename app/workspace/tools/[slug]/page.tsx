import {notFound} from "next/navigation";
import {modules,moduleFor} from "@/lib/workspace";
import Workspace from "@/components/SuiteWorkspace";
export function generateStaticParams(){return modules.map(m=>({slug:m.slug}))}
export const dynamicParams=false;
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const m=moduleFor((await params).slug);return {title:m?.name+" workspace",robots:{index:false,follow:false}}}
export default async function Page({params}:{params:Promise<{slug:string}>}){const m=moduleFor((await params).slug);if(!m)notFound();return <Workspace module={m}/>}
