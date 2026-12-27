import {modules} from "./workspace";
export type Access = {plan:string,status:string,modules:string[],expires_at:string};
export type Delivery = {id:string,owner_id:string,modules:string[],kind:"app"|"renewal",filename:string,enabled:boolean,created_at:string,valid_until:string};
const validModules=new Set(modules.map(m=>m.slug));
export const uuid=(x:unknown):x is string=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export function active(e:Access|null,now=Date.now()):e is Access & {status:"active"} {
 return !!e&&e.status==="active"&&Number.isFinite(Date.parse(e.expires_at))&&Date.parse(e.expires_at)>now&&Array.isArray(e.modules)&&e.modules.length>0&&e.modules.every(m=>validModules.has(m));
}
export function canDownload(owner:string,e:Access|null,d:Delivery,now=Date.now()){
 return active(e,now)&&d.enabled===true&&d.owner_id===owner&&uuid(owner)&&uuid(d.id)&&Array.isArray(d.modules)&&d.modules.length>0&&d.modules.every(m=>e.modules.includes(m))&&Number.isFinite(Date.parse(d.valid_until))&&Date.parse(d.valid_until)>now&&Date.parse(d.valid_until)<=Date.parse(e.expires_at)&&((d.kind==="renewal"&&d.filename==="license.json")||(d.kind==="app"&&/^EURABYTE_[A-Za-z0-9_-]{1,80}\.zip$/.test(d.filename)));
}
export function storagePath(d:Delivery){return d.owner_id+"/"+d.id+"/"+d.filename;}
