-- Откат: возврат к secret_key
ALTER TABLE users RENAME COLUMN password_hash TO secret_key;
