// Proposed introductory monthly price per single product, not a live price registry.
// International buyers explicitly choose the charge currency; INR domestic checkout requires a separate provider.
export const launchPrices=[{currency:"INR",minor:39900,market:"India",provider:"domestic"},{currency:"USD",minor:799,market:"International",provider:"paypal"},{currency:"EUR",minor:749,market:"International",provider:"paypal"},{currency:"GBP",minor:649,market:"International",provider:"paypal"}] as const;
export const formatLaunchPrice=(currency:string,minor:number)=>new Intl.NumberFormat("en",{style:"currency",currency}).format(minor/100);
