package main

import (
	"backend/config"
	"backend/database"
	"backend/handlers"
	"backend/middleware"
	"fmt"
	"log"
	"net/http"

	"github.com/gorilla/mux"
)

func main() {
	// Загружаем конфигурацию
	if err := config.LoadConfig(); err != nil {
		log.Fatal("Ошибка загрузки конфигурации:", err)
	}

	cfg := config.AppConfig

	r := mux.NewRouter()

	// Подключаемся к БД используя конфигурацию
	_, err := database.Connect(cfg.GetDatabaseURL())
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

	// Выводим информацию о запуске сервера
	serverAddr := cfg.GetServerAddress()
	publicURL := cfg.GetPublicURL()

	fmt.Printf("╔════════════════════════════════════════════════════════╗\n")
	fmt.Printf("║          Arizona Logger - Backend Server              ║\n")
	fmt.Printf("╠════════════════════════════════════════════════════════╣\n")
	fmt.Printf("║ Mode:       %-43s║\n", cfg.ServerType)
	fmt.Printf("║ Listening:  %-43s║\n", serverAddr)
	fmt.Printf("║ Public URL: %-43s║\n", publicURL)
	fmt.Printf("║ Database:   %-43s║\n", cfg.DBName)
	fmt.Printf("╚════════════════════════════════════════════════════════╝\n")

	if err := http.ListenAndServe(serverAddr, nil); err != nil {
		log.Fatal("Ошибка запуска сервера:", err)
	}
}
