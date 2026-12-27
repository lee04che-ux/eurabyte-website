export function safeReturnTo(value:string|null|undefined):string{
 if(value==="/dashboard"||value==="/products")return value;
 if(value&&/^\/workspace\/tools\/[a-z0-9-]+$/.test(value))return value;
 return "/dashboard";
}
