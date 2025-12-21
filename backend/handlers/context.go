package handlers

import "context"

func getNicknameFromContext(ctx context.Context) (string, bool) {
	nickname, ok := ctx.Value("nickname").(string)
	if !ok || nickname == "" {
		return "", false
	}
	return nickname, true
}
