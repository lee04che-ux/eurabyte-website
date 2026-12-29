import {isAccountPath} from "./account-nav";
export function safeReturnTo(value:string|null|undefined):string{
 if(value&&(isAccountPath(value)||value==="/products"||value==="/pricing"))return value;
 if(value&&/^\/(?:workspace\/tools|checkout)\/[a-z0-9-]+$/.test(value))return value;
 if(value&&/^\/dashboard\/billing\/receipt\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value))return value;
 if(value&&/^\/workspace\/(?:tenant|manage)\/[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(value))return value;
 return "/dashboard";
}
