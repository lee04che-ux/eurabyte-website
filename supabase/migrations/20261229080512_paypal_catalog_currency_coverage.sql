-- Widen supported settlement price codes only; no existing plan is activated.
alter table public.paypal_plan_registry drop constraint paypal_plan_registry_currency_check;
alter table public.paypal_plan_registry add constraint paypal_plan_registry_currency_check check(currency in ('AUD','CAD','CHF','CZK','DKK','EUR','GBP','HKD','ILS','JPY','MXN','NOK','NZD','PHP','PLN','SEK','SGD','THB','USD'));
alter table public.paypal_checkout_intents drop constraint paypal_checkout_intents_currency_check;
alter table public.paypal_checkout_intents add constraint paypal_checkout_intents_currency_check check(currency in ('AUD','CAD','CHF','CZK','DKK','EUR','GBP','HKD','ILS','JPY','MXN','NOK','NZD','PHP','PLN','SEK','SGD','THB','USD'));