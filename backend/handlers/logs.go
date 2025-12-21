package handlers

import (
	"backend/database"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// Добавить лог
func AddLog(nickname, textlog string) error {
	_, err := database.Pool.Exec(context.Background(),
		"INSERT INTO logs (nickname, textlog) VALUES ($1, $2)",
		nickname, textlog)
	return err
}

// Получить лог по ID
func GetLog(id int) (string, string, error) {
	var nickname, textlog string
	err := database.Pool.QueryRow(context.Background(),
		"SELECT nickname, textlog FROM logs WHERE id = $1", id).Scan(&nickname, &textlog)
	return nickname, textlog, err
}

// Получить все логи
func GetAllLogs() error {
	rows, err := database.Pool.Query(context.Background(),
		"SELECT id, nickname, textlog FROM logs")
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var id int
		var nickname, textlog string

		err := rows.Scan(&id, &nickname, &textlog)
		if err != nil {
			return err
		}

		fmt.Printf("ID: %d, Nickname: %s, Log: %s\n",
			id, nickname, textlog)
	}

	return rows.Err()
}

// Обновить лог
func UpdateLog(id int, newTextlog string) error {
	_, err := database.Pool.Exec(context.Background(),
		"UPDATE logs SET textlog = $1 WHERE id = $2",
		newTextlog, id)
	return err
}

// Удалить лог
func DeleteLog(id int) error {
	_, err := database.Pool.Exec(context.Background(),
		"DELETE FROM logs WHERE id = $1", id)
	return err
}

// Log структура для JSON
type Log struct {
	ID        int       `json:"id"`
	Nickname  string    `json:"nickname"`
	TextLog   string    `json:"textlog"`
	CreatedAt time.Time `json:"created_at"`
}

// GetLogsHandler - API endpoint для получения логов с фильтрацией по дате и nickname
func GetLogsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	nickname, ok := getNicknameFromContext(r.Context())
	if !ok {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	// Получаем параметры даты из query
	dateParam := r.URL.Query().Get("date")

	var rows interface {
		Next() bool
		Scan(dest ...interface{}) error
		Close()
		Err() error
	}
	var err error

	if dateParam != "" {
		// Фильтрация по дате и nickname
		rows, err = database.Pool.Query(context.Background(),
			`SELECT id, nickname, textlog, created_at
			FROM logs
			WHERE DATE(created_at) = $1 AND nickname = $2
			ORDER BY created_at DESC`,
			dateParam, nickname)
	} else {
		// Все логи для данного пользователя
		rows, err = database.Pool.Query(context.Background(),
			`SELECT id, nickname, textlog, created_at
			FROM logs
			WHERE nickname = $1
			ORDER BY created_at DESC`,
			nickname)
	}

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var logs []Log
	for rows.Next() {
		var log Log
		err := rows.Scan(&log.ID, &log.Nickname, &log.TextLog, &log.CreatedAt)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		logs = append(logs, log)
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(logs)
}

// DeleteLogHandler - API endpoint для удаления лога (только своего)
func DeleteLogHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "DELETE, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Получаем nickname из контекста
	nickname, ok := getNicknameFromContext(r.Context())
	if !ok {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	// Получаем ID из URL параметра
	vars := r.URL.Query()
	idStr := vars.Get("id")
	if idStr == "" {
		http.Error(w, "ID не указан", http.StatusBadRequest)
		return
	}

	id := 0
	_, err := fmt.Sscanf(idStr, "%d", &id)
	if err != nil {
		http.Error(w, "Неверный формат ID", http.StatusBadRequest)
		return
	}

	// Проверяем, что лог принадлежит пользователю
	var logNickname string
	err = database.Pool.QueryRow(context.Background(),
		"SELECT nickname FROM logs WHERE id = $1", id).Scan(&logNickname)
	if err != nil {
		http.Error(w, "Лог не найден", http.StatusNotFound)
		return
	}

	if logNickname != nickname {
		http.Error(w, "Нет прав на удаление этого лога", http.StatusForbidden)
		return
	}

	err = DeleteLog(id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Лог успешно удален"})
}
