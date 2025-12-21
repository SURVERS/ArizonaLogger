package main

import (
	"backend/database"
	"backend/handlers"
	"context"
	"fmt"
	"log"
)

func main() {
	// Подключение к базе данных
	connStr := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
	if _, err := database.Connect(connStr); err != nil {
		log.Fatal(err)
	}
	defer database.Close()

	fmt.Println("Добавление тестовых логов для Egorka_Ozon...")

	// Добавляем 5 тестовых логов для Egorka_Ozon
	testLogs := []string{
		"[15:30:45] Player_One купил \"Телефон (1 шт.)\" за $5000",
		"[15:31:22] Player_Two купил \"Ноутбук (2 шт.)\" за $150000",
		"[15:32:10] Player_Three продал \"Машина (1 шт.)\" за $500000",
		"[15:33:00] Player_Four купил \"Дом (1 шт.)\" за $2000000",
		"[15:34:15] Player_Five продал \"Оружие (3 шт.)\" за $75000",
	}

	for _, logText := range testLogs {
		err := handlers.AddLog("Egorka_Ozon", logText)
		if err != nil {
			log.Printf("Ошибка добавления лога: %v", err)
		} else {
			fmt.Printf("Добавлен лог для Egorka_Ozon: %s\n", logText)
		}
	}

	// Проверяем количество логов
	fmt.Println("\n=== Проверка количества логов по никнеймам ===")
	rows, err := database.Pool.Query(context.Background(),
		"SELECT nickname, COUNT(*) FROM logs GROUP BY nickname")
	if err != nil {
		log.Fatal(err)
	}
	defer rows.Close()

	for rows.Next() {
		var nickname string
		var count int
		if err := rows.Scan(&nickname, &count); err != nil {
			log.Fatal(err)
		}
		fmt.Printf("Nickname: %s, Count: %d\n", nickname, count)
	}

	fmt.Println("\n✅ Тестовые логи успешно добавлены!")
}
