package main

import (
	"backend/database"
	"context"
	"fmt"
	"log"
	"os"
)

func main() {
	connString := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
	_, err := database.Connect(connString)
	if err != nil {
		log.Fatal("Ошибка подключения к БД:", err)
	}
	defer database.Close()

	// Читаем SQL файл
	sqlFile, err := os.ReadFile("migrations/create_users_table.sql")
	if err != nil {
		log.Fatal("Ошибка чтения SQL файла:", err)
	}

	// Выполняем SQL
	_, err = database.Pool.Exec(context.Background(), string(sqlFile))
	if err != nil {
		log.Fatal("Ошибка выполнения миграции:", err)
	}

	fmt.Println("✓ Миграция успешно выполнена!")
	fmt.Println("✓ Таблица users создана")
	fmt.Println("✓ Добавлены пользователи:")
	fmt.Println("  - Survers_NeFam (ключ: SK-8f3e9a2b4c6d1e7f9a0b3c5d8e1f4a7b)")
	fmt.Println("  - Egorka_Ozon (ключ: SK-2d7a9e4f1b8c3d5e6f0a2b4c7d9e1f3a)")
}
