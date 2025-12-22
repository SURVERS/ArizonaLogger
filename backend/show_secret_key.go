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

	// Запрашиваем никнейм
	var nickname string
	fmt.Print("Введите никнейм пользователя (формат Nick_Name): ")
	fmt.Scanln(&nickname)

	// Получаем секретный ключ
	var secretKey string
	err = pool.QueryRow(context.Background(),
		"SELECT secret_key FROM users WHERE nickname = $1",
		nickname).Scan(&secretKey)

	if err != nil {
		log.Fatal("Пользователь не найден или ошибка:", err)
	}

	fmt.Println("\n✅ Секретный ключ найден!")
	fmt.Println("📋 Никнейм:", nickname)
	fmt.Println("🔑 Секретный ключ:", secretKey)
}
