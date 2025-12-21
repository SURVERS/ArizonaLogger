package handlers

import (
	"fmt"
	"net/http"
	"regexp"
	"strings"
)

func extractNickname(text string) (nickname string, cleanedText string) {
	// Ищем паттерн: [что-то]Nickname(число): остальное
	re := regexp.MustCompile(`^\[[^\]]+\]([^(]+)\(\d+\):\s*(.+)$`)

	matches := re.FindStringSubmatch(text)

	if len(matches) >= 3 {
		nickname = strings.TrimSpace(matches[1]) // Survers_NeFam
		cleanedText = matches[2]                 // [19:45:10] Kevin_Klemm купил...
	} else {
		cleanedText = text
	}

	return nickname, cleanedText
}

func AddNewLogCentralRinok(w http.ResponseWriter, r *http.Request) {
	err := r.ParseForm()
	if err == nil {
		message := r.FormValue("message")
		nickname, cleanedText := extractNickname(message)
		AddLog(nickname, cleanedText)
		fmt.Fprintln(w, message)
		fmt.Println(GetAllLogs())
	}
}
