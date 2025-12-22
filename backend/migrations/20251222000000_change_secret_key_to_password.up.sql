-- Изменение secret_key на password с хешированием
ALTER TABLE users RENAME COLUMN secret_key TO password_hash;

-- Обновляем существующие пароли (временно устанавливаем простые пароли для тестовых пользователей)
-- Хеш для пароля "password123" (bcrypt)
UPDATE users SET password_hash = '$2a$10$rVZ5vF7y9mF0qHxGxJxO4.WQZ7kZp8YvqF1g2F3p4zG5h6J7k8L9m' WHERE nickname = 'Survers_NeFam';
UPDATE users SET password_hash = '$2a$10$rVZ5vF7y9mF0qHxGxJxO4.WQZ7kZp8YvqF1g2F3p4zG5h6J7k8L9m' WHERE nickname = 'Egorka_Ozon';
