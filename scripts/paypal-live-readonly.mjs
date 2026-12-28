// This branch must NEVER produce a deployable artifact. Read-only production diagnostic.
import {preflight} from "./paypal-preflight.mjs";
try {
 console.log("PAYPAL_CONFIG_PRESENCE "+JSON.stringify({production:process.env.VERCEL_ENV==="production",liveMode:process.env.PAYPAL_MODE==="live",modePresent:!!process.env.PAYPAL_MODE,clientIdPresent:!!process.env.PAYPAL_CLIENT_ID,clientSecretPresent:!!process.env.PAYPAL_CLIENT_SECRET}));
 if(process.env.VERCEL_ENV!=="production"||process.env.PAYPAL_MODE!=="live")throw Error("Live production environment is not configured.");
 const result=await preflight();console.log("PAYPAL_LIVE_READONLY_RESULT "+JSON.stringify(result));
} catch(e) {
 const safe=/^(Live production environment|Set PAYPAL|Production requires|Preview requires|Live preflight|PayPal credentials|PayPal OAuth|PayPal did not|Billing plans access|Webhooks access)/.test(e?.message||"")?e.message:"Live diagnostic failed.";
 console.log("PAYPAL_LIVE_READONLY_FAILURE "+safe);
} finally {
 console.log("DIAGNOSTIC_ONLY: intentional build failure; no production domain promotion or checkout.");
 process.exit(1);
}
