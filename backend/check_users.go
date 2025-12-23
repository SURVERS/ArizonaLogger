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

	fmt.Println("📋 Список пользователей и их секретных ключей:")
	fmt.Println("================================================")

	// Получаем всех пользователей
	rows, err := pool.Query(context.Background(),
		"SELECT nickname, secret_key FROM users ORDER BY id")

	if err != nil {
		log.Fatal("Ошибка запроса:", err)
	}
	defer rows.Close()

	for rows.Next() {
		var nickname, secretKey string
		if err := rows.Scan(&nickname, &secretKey); err != nil {
			log.Fatal("Ошибка чтения:", err)
		}
		fmt.Printf("🔹 %s: %s\n", nickname, secretKey)
	}

	fmt.Println("================================================")
}
