package main

import (
	"backend/database"
	"backend/handlers"
	"backend/middleware"
	"fmt"
	"log"
	"net/http"

	"github.com/gorilla/mux"
)

func main() {
	r := mux.NewRouter()
	connString := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
	_, err := database.Connect(connString)
	if err != nil {
		log.Fatal("Ошибка подключения к БД:", err)
	}
	defer database.Close()

	// Публичные роуты (без авторизации)
	r.HandleFunc("/api/auth/login", handlers.LoginHandler).Methods("POST", "OPTIONS")
	r.HandleFunc("/api/auth/refresh", handlers.RefreshTokenHandler).Methods("POST", "OPTIONS")

	// Защищенные роуты (требуют авторизацию)
	protected := r.PathPrefix("/api").Subrouter()
	protected.Use(middleware.AuthMiddleware)

	protected.HandleFunc("/auth/logout", handlers.LogoutHandler).Methods("POST", "OPTIONS")
	protected.HandleFunc("/auth/me", handlers.GetMeHandler).Methods("GET", "OPTIONS")
	protected.HandleFunc("/auth/profile", handlers.UpdateProfileHandler).Methods("PUT", "OPTIONS")
	protected.HandleFunc("/auth/secret-key", handlers.GetSecretKeyHandler).Methods("GET", "OPTIONS")
	protected.HandleFunc("/auth/regenerate-key", handlers.RegenerateSecretKeyHandler).Methods("POST", "OPTIONS")

	protected.HandleFunc("/logs", handlers.GetLogsHandler).Methods("GET", "OPTIONS")
	protected.HandleFunc("/logs/delete", handlers.DeleteLogHandler).Methods("DELETE", "OPTIONS")
	protected.HandleFunc("/statistics/products", handlers.GetProductStatsHandler).Methods("GET", "OPTIONS")
	protected.HandleFunc("/statistics/earnings", handlers.GetEarningsStatsHandler).Methods("GET", "OPTIONS")
	protected.HandleFunc("/statistics/weekly-breakdown", handlers.GetWeeklyBreakdownHandler).Methods("GET", "OPTIONS")

	// Роут для создания логов (публичный, для webhook)
	r.HandleFunc("/createlog", handlers.AddNewLogCentralRinok).Methods("POST")

	http.Handle("/", r)

	fmt.Println("Server started to http://0.0.0.0:8080/")
	http.ListenAndServe("0.0.0.0:8080", nil)
}
