package utils

import (
	"html"
	"regexp"
	"strings"
)

// SanitizeInput очищает строку от опасных символов
func SanitizeInput(input string) string {
	// Экранируем HTML
	sanitized := html.EscapeString(input)

	// Удаляем потенциально опасные символы для SQL
	sanitized = strings.ReplaceAll(sanitized, "'", "")
	sanitized = strings.ReplaceAll(sanitized, "\"", "")
	sanitized = strings.ReplaceAll(sanitized, ";", "")
	sanitized = strings.ReplaceAll(sanitized, "--", "")

	return strings.TrimSpace(sanitized)
}

// ValidateNickname проверяет формат никнейма (Nick_Name)
func ValidateNickname(nickname string) bool {
	if nickname == "" {
		return false
	}

	// Должен содержать только буквы, цифры и подчеркивание
	// Формат: Nick_Name
	nicknameRegex := regexp.MustCompile(`^[a-zA-Z0-9]+_[a-zA-Z0-9]+$`)

	// Не должен содержать опасные символы
	dangerousChars := regexp.MustCompile(`[<>"'\x60;&(){}[\]\\]`)

	return nicknameRegex.MatchString(nickname) && !dangerousChars.MatchString(nickname)
}

// ValidatePassword проверяет безопасность пароля
func ValidatePassword(password string) bool {
	if len(password) < 6 {
		return false
	}

	// Не должен содержать опасные символы
	dangerousChars := regexp.MustCompile(`[<>"'\x60;]`)

	return !dangerousChars.MatchString(password)
}

// ContainsSQLInjection проверяет наличие SQL инъекций
func ContainsSQLInjection(input string) bool {
	upperInput := strings.ToUpper(input)

	sqlKeywords := []string{
		"SELECT", "INSERT", "UPDATE", "DELETE", "DROP",
		"CREATE", "ALTER", "EXEC", "EXECUTE", "UNION",
		"--", "/*", "*/", "XP_", "SP_",
	}

	for _, keyword := range sqlKeywords {
		if strings.Contains(upperInput, keyword) {
			return true
		}
	}

	// Проверка на OR/AND с равенством (типичные инъекции)
	orPattern := regexp.MustCompile(`(?i)\bOR\b.*=`)
	andPattern := regexp.MustCompile(`(?i)\bAND\b.*=`)

	return orPattern.MatchString(input) || andPattern.MatchString(input)
}

// ValidateTheme проверяет допустимость темы
func ValidateTheme(theme string) bool {
	return theme == "dark" || theme == "light"
}
