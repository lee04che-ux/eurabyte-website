import {sandboxPilotEnabled} from "./paypal-sandbox-checkout.mjs";
export function workspaceAccessEnvironments(env=process.env,allowPreviewSimulator=false){
 if(sandboxPilotEnabled(env))return allowPreviewSimulator?["paypal_sandbox","sandbox"]:["paypal_sandbox"];
 if(env.VERCEL_ENV==="preview"&&env.EURABYTE_DEMO_CHECKOUT==="true"&&!!env.EURABYTE_SANDBOX_CHECKOUT_TOKEN)return ["sandbox"];
 return ["live"];
}
