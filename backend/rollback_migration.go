package main

import (
	"context"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func main() {
	// Загружаем .env
	godotenv.Load()

	// Подключаемся к БД
	dbURL := fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=disable",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"))

	pool, err := pgxpool.New(context.Background(), dbURL)
	if err != nil {
		log.Fatal("Ошибка подключения к БД:", err)
	}
	defer pool.Close()

	fmt.Println("🔄 Откат миграции: password_hash -> secret_key")

	// Переименовываем колонку обратно
	_, err = pool.Exec(context.Background(),
		"ALTER TABLE users RENAME COLUMN password_hash TO secret_key")

	if err != nil {
		log.Fatal("Ошибка отката миграции:", err)
	}

	fmt.Println("✅ Колонка переименована: password_hash -> secret_key")

	// Обновляем пароли на простые секретные ключи
	fmt.Println("🔄 Обновление паролей пользователей...")

	// Survers_NeFam
	_, err = pool.Exec(context.Background(),
		"UPDATE users SET secret_key = $1 WHERE nickname = $2",
		"SK-survers-secret-2025", "Survers_NeFam")

	if err != nil {
		log.Fatal("Ошибка обновления Survers_NeFam:", err)
	}

	// Egorka_Ozon
	_, err = pool.Exec(context.Background(),
		"UPDATE users SET secret_key = $1 WHERE nickname = $2",
		"SK-egorka-secret-2025", "Egorka_Ozon")

	if err != nil {
		log.Fatal("Ошибка обновления Egorka_Ozon:", err)
	}

	fmt.Println("\n✅ Миграция успешно откачена!")
	fmt.Println("\n📋 Новые секретные ключи:")
	fmt.Println("   Survers_NeFam: SK-survers-secret-2025")
	fmt.Println("   Egorka_Ozon:   SK-egorka-secret-2025")
	fmt.Println("\n⚠️  Используй эти ключи для входа!")
}
