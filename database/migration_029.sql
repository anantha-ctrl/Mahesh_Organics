UPDATE settings
SET `value` = 'Mahesh Organics'
WHERE `key` = 'store_name'
  AND `value` = 'Novo Clothing';

UPDATE settings
SET `value` = 'Mahesh Organics'
WHERE `key` = 'landing_hero_eyebrow'
  AND `value` = 'Novo Clothing — Est. Elegance';

UPDATE settings
SET `value` = 'Thank you for shopping with Mahesh Organics!'
WHERE `key` = 'billing_footer_note'
  AND `value` = 'Thank you for shopping with Novo Clothing!';

UPDATE settings
SET `value` = 'Mahesh Organics'
WHERE `key` IN ('upi_payee_name', 'bank_account_name')
  AND `value` = 'Novo Clothing';
