export function safeReturnTo(value:string|null|undefined):string{
 if(value==="/dashboard"||value==="/products")return value;
 if(value&&/^\/(?:workspace\/tools|checkout)\/[a-z0-9-]+$/.test(value))return value;
 if(value&&/^\/workspace\/(?:tenant|manage)\/[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(value))return value;
 return "/dashboard";
}
