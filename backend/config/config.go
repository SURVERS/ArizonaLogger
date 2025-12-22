package config

import (
	"fmt"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	ServerType       string
	ServerHost       string
	ServerPort       string
	ProductionIP     string
	ProductionDomain string
	DBHost           string
	DBPort           string
	DBUser           string
	DBPassword       string
	DBName           string
	JWTSecret        string
	CORSOrigin       string
}

var AppConfig *Config

// LoadConfig загружает конфигурацию из .env файла
func LoadConfig() error {
	// Загружаем .env файл
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found, using default values")
	}

	AppConfig = &Config{
		ServerType:       getEnv("SERVER_TYPE", "test"),
		ServerHost:       getEnv("SERVER_HOST", "0.0.0.0"),
		ServerPort:       getEnv("SERVER_PORT", "8080"),
		ProductionIP:     getEnv("PRODUCTION_IP", "91.201.41.66"),
		ProductionDomain: getEnv("PRODUCTION_DOMAIN", ""),
		DBHost:           getEnv("DB_HOST", "localhost"),
		DBPort:           getEnv("DB_PORT", "5432"),
		DBUser:           getEnv("DB_USER", "postgres"),
		DBPassword:       getEnv("DB_PASSWORD", "123123"),
		DBName:           getEnv("DB_NAME", "arizonalogger_db"),
		JWTSecret:        getEnv("JWT_SECRET", "arizona-logger-super-secret-key-2025"),
		CORSOrigin:       getEnv("CORS_ORIGIN", "*"),
	}

	return nil
}

// GetDatabaseURL возвращает строку подключения к БД
func (c *Config) GetDatabaseURL() string {
	return fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=disable",
		c.DBUser, c.DBPassword, c.DBHost, c.DBPort, c.DBName)
}

// GetServerAddress возвращает адрес сервера для запуска
func (c *Config) GetServerAddress() string {
	return fmt.Sprintf("%s:%s", c.ServerHost, c.ServerPort)
}

// GetPublicURL возвращает публичный URL сервера
func (c *Config) GetPublicURL() string {
	if strings.ToLower(c.ServerType) == "production" {
		if c.ProductionDomain != "" {
			return fmt.Sprintf("http://%s:%s", c.ProductionDomain, c.ServerPort)
		}
		return fmt.Sprintf("http://%s:%s", c.ProductionIP, c.ServerPort)
	}
	return fmt.Sprintf("http://localhost:%s", c.ServerPort)
}

// IsProduction проверяет, запущен ли сервер в production режиме
func (c *Config) IsProduction() bool {
	return strings.ToLower(c.ServerType) == "production"
}

// getEnv получает значение переменной окружения или возвращает дефолтное значение
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
