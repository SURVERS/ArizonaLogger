// Утилиты для валидации и санитизации ввода

/**
 * Экранирование HTML символов для предотвращения XSS
 */
export const escapeHtml = (text) => {
  if (!text) return '';

  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
};

/**
 * Удаление всех HTML тегов
 */
export const stripHtml = (html) => {
  if (!html) return '';

  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
};

/**
 * Валидация никнейма (формат Nick_Name)
 */
export const validateNickname = (nickname) => {
  if (!nickname) return false;

  // Только буквы, цифры и подчеркивание, должно содержать хотя бы одно подчеркивание
  const nicknameRegex = /^[a-zA-Z0-9]+_[a-zA-Z0-9]+$/;

  // Не должно содержать опасных символов
  const dangerousChars = /[<>\"'`;&(){}[\]\\]/;

  return nicknameRegex.test(nickname) && !dangerousChars.test(nickname);
};

/**
 * Валидация пароля
 */
export const validatePassword = (password) => {
  if (!password) return false;

  // Минимум 6 символов, не должно содержать опасных HTML/SQL символов
  const dangerousChars = /[<>\"'`;]/;

  return password.length >= 6 && !dangerousChars.test(password);
};

/**
 * Валидация URL аватара
 */
export const validateAvatarUrl = (url) => {
  if (!url) return true; // Пустой URL допустим

  try {
    const urlObj = new URL(url);
    // Только http/https протоколы
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return false;
    }

    // Не должно содержать javascript:
    if (url.toLowerCase().includes('javascript:')) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

/**
 * Санитизация строки - удаление опасных символов
 */
export const sanitizeInput = (input) => {
  if (!input) return '';

  // Удаляем HTML теги
  let sanitized = stripHtml(input);

  // Удаляем SQL инъекции
  sanitized = sanitized.replace(/['";\\]/g, '');

  // Удаляем script теги и события
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');

  return sanitized.trim();
};

/**
 * Проверка на SQL инъекции
 */
export const containsSqlInjection = (input) => {
  if (!input) return false;

  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/i,
    /(--|#|\/\*|\*\/)/,
    /(\bOR\b.*=.*)/i,
    /(\bAND\b.*=.*)/i,
    /('.*--)/,
    /(;.*)/
  ];

  return sqlPatterns.some(pattern => pattern.test(input));
};
