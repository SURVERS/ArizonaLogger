-- Создание таблицы users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nickname VARCHAR(100) UNIQUE NOT NULL,
    secret_key VARCHAR(255) NOT NULL,
    avatar_url TEXT DEFAULT 'https://ui-avatars.com/api/?name=User&background=dc2626&color=fff&size=128',
    theme VARCHAR(20) DEFAULT 'dark',
    refresh_token TEXT,
    refresh_token_expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Добавление начальных пользователей с сгенерированными секретными ключами
INSERT INTO users (nickname, secret_key, avatar_url) VALUES
('Survers_NeFam', 'SK-8f3e9a2b4c6d1e7f9a0b3c5d8e1f4a7b', 'https://ui-avatars.com/api/?name=Survers_NeFam&background=dc2626&color=fff&size=128'),
('Egorka_Ozon', 'SK-2d7a9e4f1b8c3d5e6f0a2b4c7d9e1f3a', 'https://ui-avatars.com/api/?name=Egorka_Ozon&background=2563eb&color=fff&size=128')
ON CONFLICT (nickname) DO NOTHING;
