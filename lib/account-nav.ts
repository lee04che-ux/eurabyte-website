export const accountPages=[
 {id:"dashboard",label:"Dashboard",href:"/dashboard"},
 {id:"subscriptions",label:"My subscriptions",href:"/dashboard/subscriptions"},
 {id:"billing",label:"Billing",href:"/dashboard/billing"},
 {id:"applications",label:"Explore applications",href:"/dashboard/applications"},
 {id:"profile",label:"Profile",href:"/dashboard/profile"},
] as const;
export type AccountPageId=typeof accountPages[number]["id"];
export type AccountPath=typeof accountPages[number]["href"];
export function isAccountPath(path:string){return accountPages.some(p=>p.href===path)}
export function currentAccountPage(path:string):AccountPageId|undefined{
 if(path.startsWith("/dashboard/billing/receipt/"))return "billing";
 return accountPages.find(p=>p.href===path)?.id;
}
