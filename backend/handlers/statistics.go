package handlers

import (
	"backend/database"
	"context"
	"encoding/json"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// ProductStat структура для статистики товаров
type ProductStat struct {
	ProductName  string  `json:"product_name"`
	TotalSales   int     `json:"total_sales"`
	TotalRevenue float64 `json:"total_revenue"`
	TotalQuantity int    `json:"total_quantity"`
}

// EarningsStats структура для статистики заработка
type EarningsStats struct {
	Daily   float64 `json:"daily"`
	Weekly  float64 `json:"weekly"`
}

// DayEarnings структура для заработка по дню недели
type DayEarnings struct {
	Day      string  `json:"day"`
	DayName  string  `json:"day_name"`
	Earnings float64 `json:"earnings"`
}

// WeeklyBreakdown структура для детальной статистики по дням недели
type WeeklyBreakdown struct {
	Days []DayEarnings `json:"days"`
}

// ParseProductFromLog парсит название товара, количество и цену из текста лога
func ParseProductFromLog(textlog string) (productName string, quantity int, price float64, transactionType string, ok bool) {
	// Паттерны для парсинга:
	// "купил "Товар (количество)" за $цена"
	// "продал "Товар (количество)" за $цена"

	buyPattern := regexp.MustCompile(`купил\s+"([^"]+)"\s+за\s+\$([0-9,]+)`)
	sellPattern := regexp.MustCompile(`продал\s+"([^"]+)"\s+за\s+\$([0-9,]+)`)

	var matches []string
	var fullProductName string

	if matches = buyPattern.FindStringSubmatch(textlog); len(matches) >= 3 {
		fullProductName = matches[1]
		priceStr := strings.ReplaceAll(matches[2], ",", "")
		price, _ = strconv.ParseFloat(priceStr, 64)
		transactionType = "buy" // "купил" означает что пользователь купил (расход)

		// Извлекаем название товара и количество
		productName, quantity = extractProductNameAndQuantity(fullProductName)
		return productName, quantity, price, transactionType, true
	}

	if matches = sellPattern.FindStringSubmatch(textlog); len(matches) >= 3 {
		fullProductName = matches[1]
		priceStr := strings.ReplaceAll(matches[2], ",", "")
		price, _ = strconv.ParseFloat(priceStr, 64)
		transactionType = "sell" // "продал" означает что пользователь продал (доход)

		// Извлекаем название товара и количество
		productName, quantity = extractProductNameAndQuantity(fullProductName)
		return productName, quantity, price, transactionType, true
	}

	return "", 0, 0, "", false
}

// extractProductNameAndQuantity извлекает название товара и количество из строки типа "Товар (7 шт.)"
func extractProductNameAndQuantity(fullName string) (productName string, quantity int) {
	// Паттерн для извлечения количества в скобках
	quantityPattern := regexp.MustCompile(`\((\d+)\s*(?:шт\.?)?\)`)

	matches := quantityPattern.FindStringSubmatch(fullName)
	if len(matches) >= 2 {
		quantity, _ = strconv.Atoi(matches[1])
		// Убираем часть с количеством из названия
		productName = strings.TrimSpace(quantityPattern.ReplaceAllString(fullName, ""))
	} else {
		// Если количество не найдено, считаем количество = 1
		productName = fullName
		quantity = 1
	}

	return productName, quantity
}

// GetProductStatsHandler - API endpoint для получения статистики товаров
func GetProductStatsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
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

	// Получаем параметры
	dateParam := r.URL.Query().Get("date")
	typeParam := r.URL.Query().Get("type") // "buy", "sell", или пусто для всех
	sortParam := r.URL.Query().Get("sort") // "sales" или "revenue"

	var rows interface {
		Next() bool
		Scan(dest ...interface{}) error
		Close()
		Err() error
	}
	var err error

	// Запрос логов с фильтрацией по nickname
	if dateParam != "" {
		rows, err = database.Pool.Query(context.Background(),
			`SELECT textlog FROM logs WHERE DATE(created_at) = $1 AND nickname = $2`,
			dateParam, nickname)
	} else {
		rows, err = database.Pool.Query(context.Background(),
			`SELECT textlog FROM logs WHERE nickname = $1`,
			nickname)
	}

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	// Мапа для подсчета статистики по товарам
	statsMap := make(map[string]*ProductStat)

	// Парсим каждый лог
	for rows.Next() {
		var textlog string
		if err := rows.Scan(&textlog); err != nil {
			continue
		}

		productName, quantity, price, transactionType, ok := ParseProductFromLog(textlog)
		if !ok {
			continue
		}

		// Фильтруем по типу транзакции если указан
		if typeParam != "" && typeParam != transactionType {
			continue
		}

		// Обновляем статистику
		if stat, exists := statsMap[productName]; exists {
			stat.TotalSales++
			stat.TotalRevenue += price
			stat.TotalQuantity += quantity
		} else {
			statsMap[productName] = &ProductStat{
				ProductName:   productName,
				TotalSales:    1,
				TotalRevenue:  price,
				TotalQuantity: quantity,
			}
		}
	}

	if err = rows.Err(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Конвертируем мапу в слайс
	stats := make([]ProductStat, 0, len(statsMap))
	for _, stat := range statsMap {
		stats = append(stats, *stat)
	}

	// Сортируем в зависимости от параметра sort
	// По умолчанию сортируем по количеству продаж
	if sortParam == "revenue" {
		// Сортировка по выручке (от большей к меньшей)
		for i := 0; i < len(stats)-1; i++ {
			for j := 0; j < len(stats)-i-1; j++ {
				if stats[j].TotalRevenue < stats[j+1].TotalRevenue {
					stats[j], stats[j+1] = stats[j+1], stats[j]
				}
			}
		}
	} else {
		// Сортировка по количеству продаж (от большего к меньшему)
		for i := 0; i < len(stats)-1; i++ {
			for j := 0; j < len(stats)-i-1; j++ {
				if stats[j].TotalSales < stats[j+1].TotalSales {
					stats[j], stats[j+1] = stats[j+1], stats[j]
				}
			}
		}
	}

	json.NewEncoder(w).Encode(stats)
}

// GetEarningsStatsHandler - API endpoint для статистики заработка
func GetEarningsStatsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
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

	// Получаем параметр type из query (buy, sell, или пусто для всех)
	typeParam := r.URL.Query().Get("type")

	now := time.Now()
	today := now.Format("2006-01-02")
	weekAgo := now.AddDate(0, 0, -7).Format("2006-01-02")

	// Получаем логи за сегодня для данного пользователя
	dailyRows, err := database.Pool.Query(context.Background(),
		`SELECT textlog FROM logs WHERE DATE(created_at) = $1 AND nickname = $2`,
		today, nickname)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer dailyRows.Close()

	var dailyEarnings float64
	for dailyRows.Next() {
		var textlog string
		if err := dailyRows.Scan(&textlog); err != nil {
			continue
		}

		_, _, price, transactionType, ok := ParseProductFromLog(textlog)
		if !ok {
			continue
		}

		// Если typeParam пустой - считаем только продажи (доход)
		// Если typeParam = "sell" - считаем продажи
		// Если typeParam = "buy" - считаем покупки
		if typeParam == "" || typeParam == "sell" {
			if transactionType == "sell" {
				dailyEarnings += price
			}
		} else if typeParam == "buy" {
			if transactionType == "buy" {
				dailyEarnings += price
			}
		}
	}

	// Получаем логи за последнюю неделю для данного пользователя
	weeklyRows, err := database.Pool.Query(context.Background(),
		`SELECT textlog FROM logs WHERE DATE(created_at) >= $1 AND nickname = $2`,
		weekAgo, nickname)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer weeklyRows.Close()

	var weeklyEarnings float64
	for weeklyRows.Next() {
		var textlog string
		if err := weeklyRows.Scan(&textlog); err != nil {
			continue
		}

		_, _, price, transactionType, ok := ParseProductFromLog(textlog)
		if !ok {
			continue
		}

		// Аналогично для недельной статистики
		if typeParam == "" || typeParam == "sell" {
			if transactionType == "sell" {
				weeklyEarnings += price
			}
		} else if typeParam == "buy" {
			if transactionType == "buy" {
				weeklyEarnings += price
			}
		}
	}

	stats := EarningsStats{
		Daily:  dailyEarnings,
		Weekly: weeklyEarnings,
	}

	json.NewEncoder(w).Encode(stats)
}

// GetWeeklyBreakdownHandler - API endpoint для детальной статистики по дням недели
func GetWeeklyBreakdownHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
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

	// Получаем параметр type из query (buy, sell, или пусто для всех)
	typeParam := r.URL.Query().Get("type")

	now := time.Now()

	// Находим начало текущей недели (понедельник)
	weekday := int(now.Weekday())
	if weekday == 0 { // Воскресенье
		weekday = 7
	}
	daysFromMonday := weekday - 1
	monday := now.AddDate(0, 0, -daysFromMonday)
	monday = time.Date(monday.Year(), monday.Month(), monday.Day(), 0, 0, 0, 0, monday.Location())

	// Названия дней недели по-русски
	dayNames := []string{"Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"}

	var days []DayEarnings

	// Проходим по каждому дню недели
	for i := 0; i < 7; i++ {
		currentDay := monday.AddDate(0, 0, i)
		dayStr := currentDay.Format("2006-01-02")

		// Получаем логи за этот день для данного пользователя
		rows, err := database.Pool.Query(context.Background(),
			`SELECT textlog FROM logs WHERE DATE(created_at) = $1 AND nickname = $2`,
			dayStr, nickname)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		var dayEarnings float64
		for rows.Next() {
			var textlog string
			if err := rows.Scan(&textlog); err != nil {
				continue
			}

			_, _, price, transactionType, ok := ParseProductFromLog(textlog)
			if !ok {
				continue
			}

			// Аналогично GetEarningsStatsHandler
			if typeParam == "" || typeParam == "sell" {
				if transactionType == "sell" {
					dayEarnings += price
				}
			} else if typeParam == "buy" {
				if transactionType == "buy" {
					dayEarnings += price
				}
			}
		}
		rows.Close()

		days = append(days, DayEarnings{
			Day:      dayStr,
			DayName:  dayNames[i],
			Earnings: dayEarnings,
		})
	}

	breakdown := WeeklyBreakdown{
		Days: days,
	}

	json.NewEncoder(w).Encode(breakdown)
}
