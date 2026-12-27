insert into public.products(slug,name,trial_enabled) values
 ('billingflow','BillingFlow',false),
 ('expenseflow','ExpenseFlow',false),
 ('projectflow','ProjectFlow',false),
 ('assetflow','AssetFlow',false),
 ('serviceflow','ServiceFlow',false),
 ('timeflow','TimeFlow',false)
on conflict(slug) do nothing;
