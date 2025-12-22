package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"log"
	"os"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
)

func generateSecretKey() string {
	bytes := make([]byte, 16)
	rand.Read(bytes)
	return "SK-" + hex.EncodeToString(bytes)
}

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

	// Проверяем существует ли пользователь
	var exists bool
	err = pool.QueryRow(context.Background(),
		"SELECT EXISTS(SELECT 1 FROM users WHERE nickname = $1)",
		nickname).Scan(&exists)

	if err != nil {
		log.Fatal("Ошибка проверки пользователя:", err)
	}

	if !exists {
		log.Fatal("Пользователь с таким никнеймом не найден!")
	}

	// Генерируем новый секретный ключ
	newSecretKey := generateSecretKey()

	// Обновляем секретный ключ в БД
	_, err = pool.Exec(context.Background(),
		"UPDATE users SET secret_key = $1, updated_at = NOW() WHERE nickname = $2",
		newSecretKey, nickname)

	if err != nil {
		log.Fatal("Ошибка обновления секретного ключа:", err)
	}

	fmt.Println("\n✅ Секретный ключ успешно обновлен!")
	fmt.Println("📋 Никнейм:", nickname)
	fmt.Println("🔑 Новый секретный ключ:", newSecretKey)
	fmt.Println("\n⚠️  ВАЖНО: Сохрани этот ключ! Он не будет показан снова.")
}
