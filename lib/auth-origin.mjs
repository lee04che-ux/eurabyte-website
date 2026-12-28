// One trusted OAuth origin per deployment environment. Never derive an auth redirect
// from an arbitrary Host header or return_to parameter.
export const SANDBOX_ORIGIN = "https://eurabyte-website-git-integration-p-f83f44-lee04che-uxs-projects.vercel.app";
export const PRODUCTION_ORIGIN = "https://eurabyte.com";
export function centralAuthOrigin(env = process.env) {
  if (env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === "integration/paypal-billing-preflight") return SANDBOX_ORIGIN;
  if (env.VERCEL_ENV === "production") return PRODUCTION_ORIGIN;
  return null;
}
export function tenantPath(label) {
  return typeof label === "string" && /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(label) ? "/workspace/tenant/" + label : null;
}
export function tenantFromPath(path) {
  if (typeof path !== "string") return null;
  const label = path.slice("/workspace/tenant/".length);
  return tenantPath(label) === path ? label : null;
}

export function canonicalCallbackAllowed(requestOrigin,env=process.env){
 const canonical=centralAuthOrigin(env);
 return canonical===null||requestOrigin===canonical;
}
export function canonicalWorkspaceRedirect(hostPath,label,env=process.env){
 const canonical=centralAuthOrigin(env),path=tenantPath(label);
 if(!canonical||!path)return null;
 if(hostPath==="/"||hostPath===path)return canonical+path;
 if(hostPath==="/login")return canonical+"/login?next="+encodeURIComponent(path);
 return null;
}
