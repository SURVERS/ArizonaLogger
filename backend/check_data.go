package main

import (
	"backend/database"
	"context"
	"fmt"
	"log"
)

func main() {
	// Инициализация базы данных
	connStr := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
	if _, err := database.Connect(connStr); err != nil {
		log.Fatal(err)
	}
	defer database.Close()

	fmt.Println("=== Проверка пользователей ===")
	rows, err := database.Pool.Query(context.Background(), "SELECT id, nickname FROM users")
	if err != nil {
		log.Fatal(err)
	}
	defer rows.Close()

	for rows.Next() {
		var id int
		var nickname string
		if err := rows.Scan(&id, &nickname); err != nil {
			log.Fatal(err)
		}
		fmt.Printf("User ID: %d, Nickname: %s\n", id, nickname)
	}

	fmt.Println("\n=== Проверка логов (первые 10) ===")
	logsRows, err := database.Pool.Query(context.Background(),
		"SELECT id, nickname, textlog FROM logs LIMIT 10")
	if err != nil {
		log.Fatal(err)
	}
	defer logsRows.Close()

	for logsRows.Next() {
		var id int
		var nickname string
		var textlog string
		if err := logsRows.Scan(&id, &nickname, &textlog); err != nil {
			log.Fatal(err)
		}
		fmt.Printf("Log ID: %d, Nickname: %s, Text: %s\n", id, nickname, textlog)
	}

	fmt.Println("\n=== Проверка количества логов по никнеймам ===")
	countRows, err := database.Pool.Query(context.Background(),
		"SELECT nickname, COUNT(*) FROM logs GROUP BY nickname")
	if err != nil {
		log.Fatal(err)
	}
	defer countRows.Close()

	for countRows.Next() {
		var nickname string
		var count int
		if err := countRows.Scan(&nickname, &count); err != nil {
			log.Fatal(err)
		}
		fmt.Printf("Nickname: %s, Count: %d\n", nickname, count)
	}
}
