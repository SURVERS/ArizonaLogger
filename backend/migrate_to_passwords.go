package main

import (
	"backend/database"
	"context"
	"fmt"
	"log"

	"golang.org/x/crypto/bcrypt"
)

func main() {
	// Подключение к БД
	connStr := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
	_, err := database.Connect(connStr)
	if err != nil {
		log.Fatal(err)
	}
	defer database.Close()

	fmt.Println("Начало миграции секретных ключей на пароли...")

	// Хешируем пароль "password123" для тестовых пользователей
	testPassword := "password123"
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(testPassword), bcrypt.DefaultCost)
	if err != nil {
		log.Fatal("Ошибка хеширования пароля:", err)
	}

	fmt.Printf("Тестовый пароль для всех пользователей: %s\n", testPassword)
	fmt.Printf("Хеш пароля: %s\n\n", string(hashedPassword))

	// Обновляем всех пользователей
	users := []string{"Survers_NeFam", "Egorka_Ozon"}

	for _, nickname := range users {
		_, err := database.Pool.Exec(context.Background(),
			`UPDATE users SET password_hash = $1 WHERE nickname = $2`,
			string(hashedPassword), nickname)

		if err != nil {
			log.Printf("Ошибка обновления пользователя %s: %v\n", nickname, err)
		} else {
			fmt.Printf("✅ Пользователь %s обновлён. Пароль: %s\n", nickname, testPassword)
		}
	}

	fmt.Println("\n✅ Миграция завершена!")
	fmt.Println("Теперь все пользователи могут войти с паролем: password123")
}
