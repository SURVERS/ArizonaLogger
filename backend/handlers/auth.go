package handlers

import (
	"backend/database"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

var jwtSecretKey = []byte("arizona-logger-super-secret-key-2025")

// User структура пользователя
type User struct {
	ID                    int       `json:"id"`
	Nickname              string    `json:"nickname"`
	SecretKey             string    `json:"secret_key,omitempty"`
	AvatarURL             string    `json:"avatar_url"`
	Theme                 string    `json:"theme"`
	RefreshToken          string    `json:"-"`
	RefreshTokenExpiresAt time.Time `json:"-"`
	CreatedAt             time.Time `json:"created_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}

// LoginRequest структура запроса авторизации
type LoginRequest struct {
	Nickname  string `json:"nickname"`
	SecretKey string `json:"secret_key"`
}

// LoginResponse структура ответа авторизации
type LoginResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	User         User   `json:"user"`
}

// RefreshRequest структура запроса обновления токена
type RefreshRequest struct {
	RefreshToken string `json:"refresh_token"`
}

// Claims структура для JWT токенов
type Claims struct {
	UserID   int    `json:"user_id"`
	Nickname string `json:"nickname"`
	jwt.RegisteredClaims
}

// GenerateSecretKey генерирует новый секретный ключ
func GenerateSecretKey() string {
	bytes := make([]byte, 16)
	rand.Read(bytes)
	return "SK-" + hex.EncodeToString(bytes)
}

// GenerateAccessToken генерирует access token (3 минуты)
func GenerateAccessToken(userID int, nickname string) (string, error) {
	expirationTime := time.Now().Add(3 * time.Minute)
	claims := &Claims{
		UserID:   userID,
		Nickname: nickname,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecretKey)
}

// GenerateRefreshToken генерирует refresh token (30 дней)
func GenerateRefreshToken(userID int, nickname string) (string, error) {
	expirationTime := time.Now().Add(30 * 24 * time.Hour)
	claims := &Claims{
		UserID:   userID,
		Nickname: nickname,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecretKey)
}

// ValidateToken проверяет JWT токен
func ValidateToken(tokenString string) (*Claims, error) {
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		return jwtSecretKey, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, jwt.ErrSignatureInvalid
	}

	return claims, nil
}

// LoginHandler обрабатывает авторизацию
func LoginHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Неверный формат данных", http.StatusBadRequest)
		return
	}

	// Проверяем формат никнейма
	if !strings.Contains(req.Nickname, "_") {
		http.Error(w, "Никнейм должен быть в формате Nick_Name", http.StatusBadRequest)
		return
	}

	// Ищем пользователя в БД
	var user User
	err := database.Pool.QueryRow(context.Background(),
		`SELECT id, nickname, secret_key, avatar_url, theme, created_at, updated_at
		FROM users WHERE nickname = $1`,
		req.Nickname).Scan(
		&user.ID, &user.Nickname, &user.SecretKey, &user.AvatarURL,
		&user.Theme, &user.CreatedAt, &user.UpdatedAt)

	if err != nil {
		http.Error(w, "Пользователь не найден", http.StatusUnauthorized)
		return
	}

	// Проверяем секретный ключ
	if user.SecretKey != req.SecretKey {
		http.Error(w, "Неверный секретный ключ", http.StatusUnauthorized)
		return
	}

	// Генерируем новые токены
	accessToken, err := GenerateAccessToken(user.ID, user.Nickname)
	if err != nil {
		http.Error(w, "Ошибка генерации токена", http.StatusInternalServerError)
		return
	}

	refreshToken, err := GenerateRefreshToken(user.ID, user.Nickname)
	if err != nil {
		http.Error(w, "Ошибка генерации refresh токена", http.StatusInternalServerError)
		return
	}

	// Сохраняем refresh token в БД
	refreshExpiry := time.Now().Add(30 * 24 * time.Hour)
	_, err = database.Pool.Exec(context.Background(),
		`UPDATE users SET refresh_token = $1, refresh_token_expires_at = $2, updated_at = NOW()
		WHERE id = $3`,
		refreshToken, refreshExpiry, user.ID)

	if err != nil {
		http.Error(w, "Ошибка сохранения токена", http.StatusInternalServerError)
		return
	}

	// Генерируем новый секретный ключ для следующего входа
	newSecretKey := GenerateSecretKey()
	_, err = database.Pool.Exec(context.Background(),
		`UPDATE users SET secret_key = $1, updated_at = NOW() WHERE id = $2`,
		newSecretKey, user.ID)

	if err != nil {
		http.Error(w, "Ошибка обновления секретного ключа", http.StatusInternalServerError)
		return
	}

	// Не отправляем секретный ключ в ответе
	user.SecretKey = ""

	response := LoginResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User:         user,
	}

	json.NewEncoder(w).Encode(response)
}

// RefreshTokenHandler обновляет access token
func RefreshTokenHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	var req RefreshRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Неверный формат данных", http.StatusBadRequest)
		return
	}

	// Валидируем refresh token
	claims, err := ValidateToken(req.RefreshToken)
	if err != nil {
		http.Error(w, "Недействительный refresh token", http.StatusUnauthorized)
		return
	}

	// Проверяем, что refresh token существует в БД
	var dbRefreshToken string
	var expiresAt time.Time
	err = database.Pool.QueryRow(context.Background(),
		`SELECT refresh_token, refresh_token_expires_at FROM users WHERE id = $1`,
		claims.UserID).Scan(&dbRefreshToken, &expiresAt)

	if err != nil || dbRefreshToken != req.RefreshToken {
		http.Error(w, "Недействительный refresh token", http.StatusUnauthorized)
		return
	}

	// Проверяем срок действия
	if time.Now().After(expiresAt) {
		http.Error(w, "Refresh token истек", http.StatusUnauthorized)
		return
	}

	// Генерируем новый access token
	accessToken, err := GenerateAccessToken(claims.UserID, claims.Nickname)
	if err != nil {
		http.Error(w, "Ошибка генерации токена", http.StatusInternalServerError)
		return
	}

	response := map[string]string{
		"access_token": accessToken,
	}

	json.NewEncoder(w).Encode(response)
}

// LogoutHandler обрабатывает выход
func LogoutHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Получаем user ID из контекста (будет установлен middleware)
	userID := r.Context().Value("user_id")
	if userID == nil {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	// Удаляем refresh token из БД
	_, err := database.Pool.Exec(context.Background(),
		`UPDATE users SET refresh_token = NULL, refresh_token_expires_at = NULL, updated_at = NOW()
		WHERE id = $1`,
		userID)

	if err != nil {
		http.Error(w, "Ошибка выхода", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Успешный выход"})
}

// GetMeHandler возвращает данные текущего пользователя
func GetMeHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	userID := r.Context().Value("user_id")
	if userID == nil {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	var user User
	err := database.Pool.QueryRow(context.Background(),
		`SELECT id, nickname, avatar_url, theme, created_at, updated_at
		FROM users WHERE id = $1`,
		userID).Scan(
		&user.ID, &user.Nickname, &user.AvatarURL,
		&user.Theme, &user.CreatedAt, &user.UpdatedAt)

	if err != nil {
		http.Error(w, "Пользователь не найден", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(user)
}

// UpdateProfileHandler обновляет профиль пользователя
func UpdateProfileHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "PUT, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	userID := r.Context().Value("user_id")
	if userID == nil {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	var updates map[string]interface{}
	if err := json.NewDecoder(r.Body).Decode(&updates); err != nil {
		http.Error(w, "Неверный формат данных", http.StatusBadRequest)
		return
	}

	// Обновляем разрешенные поля
	if nickname, ok := updates["nickname"].(string); ok && nickname != "" {
		if !strings.Contains(nickname, "_") {
			http.Error(w, "Никнейм должен быть в формате Nick_Name", http.StatusBadRequest)
			return
		}
		_, err := database.Pool.Exec(context.Background(),
			`UPDATE users SET nickname = $1, updated_at = NOW() WHERE id = $2`,
			nickname, userID)
		if err != nil {
			http.Error(w, "Ошибка обновления никнейма", http.StatusInternalServerError)
			return
		}
	}

	if avatarURL, ok := updates["avatar_url"].(string); ok {
		_, err := database.Pool.Exec(context.Background(),
			`UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2`,
			avatarURL, userID)
		if err != nil {
			http.Error(w, "Ошибка обновления аватара", http.StatusInternalServerError)
			return
		}
	}

	if theme, ok := updates["theme"].(string); ok {
		_, err := database.Pool.Exec(context.Background(),
			`UPDATE users SET theme = $1, updated_at = NOW() WHERE id = $2`,
			theme, userID)
		if err != nil {
			http.Error(w, "Ошибка обновления темы", http.StatusInternalServerError)
			return
		}
	}

	// Возвращаем обновленного пользователя
	var user User
	err := database.Pool.QueryRow(context.Background(),
		`SELECT id, nickname, avatar_url, theme, created_at, updated_at
		FROM users WHERE id = $1`,
		userID).Scan(
		&user.ID, &user.Nickname, &user.AvatarURL,
		&user.Theme, &user.CreatedAt, &user.UpdatedAt)

	if err != nil {
		http.Error(w, "Ошибка получения пользователя", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(user)
}

// RegenerateSecretKeyHandler генерирует новый секретный ключ
func RegenerateSecretKeyHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	userID := r.Context().Value("user_id")
	if userID == nil {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	newSecretKey := GenerateSecretKey()
	_, err := database.Pool.Exec(context.Background(),
		`UPDATE users SET secret_key = $1, updated_at = NOW() WHERE id = $2`,
		newSecretKey, userID)

	if err != nil {
		http.Error(w, "Ошибка генерации ключа", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"secret_key": newSecretKey})
}

// GetSecretKeyHandler возвращает текущий секретный ключ
func GetSecretKeyHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	userID := r.Context().Value("user_id")
	if userID == nil {
		http.Error(w, "Не авторизован", http.StatusUnauthorized)
		return
	}

	var secretKey string
	err := database.Pool.QueryRow(context.Background(),
		`SELECT secret_key FROM users WHERE id = $1`,
		userID).Scan(&secretKey)

	if err != nil {
		http.Error(w, "Ошибка получения ключа", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"secret_key": secretKey})
}
