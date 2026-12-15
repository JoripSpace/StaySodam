INSERT INTO shop_payment_provider_configs(provider,display_name,enabled,status,created_at,updated_at) VALUES('manual','가상 결제',1,'configured',1,1) ON CONFLICT(provider) DO UPDATE SET enabled=1,status='configured';
INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('shop_bank_name','체험 전용',1),('shop_bank_account','000000000000',1),('shop_bank_holder','입금 불가',1),('shop_guest_checkout','1',1),('shop_operating_status','open',1),('shop_bank_deposit_hours','24',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value;
UPDATE site_settings SET setting_value=json_set(setting_value,'$.consentText','가상 예약이며 실제 숙박이나 결제는 이루어지지 않습니다. 매일 자정에 초기화됩니다.') WHERE setting_key='booking_settings';
CREATE TABLE preview_orders(order_id TEXT PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,created_at INTEGER NOT NULL);
CREATE INDEX idx_preview_reset ON preview_orders(created_at,order_id);
INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('admin_product_menu_types','["booking"]',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value;
