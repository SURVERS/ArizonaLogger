import { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { validateNickname, validatePassword, sanitizeInput, containsSqlInjection } from '../utils/validation';
import './Login.css';

const Login = ({ onLoginSuccess }) => {
  const [nickname, setNickname] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Валидация никнейма
    if (!validateNickname(nickname)) {
      setError('Неверный формат никнейма. Используйте формат: Nick_Name');
      setLoading(false);
      return;
    }

    // Валидация пароля
    if (!validatePassword(secretKey)) {
      setError('Пароль должен содержать минимум 6 символов');
      setLoading(false);
      return;
    }

    // Проверка на SQL инъекции
    if (containsSqlInjection(nickname) || containsSqlInjection(secretKey)) {
      setError('Обнаружены недопустимые символы');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        nickname: sanitizeInput(nickname),
        secret_key: sanitizeInput(secretKey)
      });

      const { access_token, refresh_token, user } = response.data;

      // Сохраняем токены в localStorage
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      localStorage.setItem('user', JSON.stringify(user));

      // Уведомляем родительский компонент об успешной авторизации
      onLoginSuccess(user);
    } catch (err) {
      setError(err.response?.data || 'Ошибка авторизации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <img
            src="https://arz-wiki.ru/wp-content/uploads/2024/05/logo_icon.c39d536b-min-1.png.webp"
            alt="Arizona RP"
            className="login-logo"
          />
          <h1>Arizona Logger</h1>
          <p>Вход в систему</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label htmlFor="nickname">Никнейм</label>
            <input
              id="nickname"
              type="text"
              placeholder="Nick_Name"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              disabled={loading}
            />
            <span className="form-hint">Формат: Nick_Name</span>
          </div>

          <div className="form-group">
            <label htmlFor="secretKey">Секретный ключ</label>
            <input
              id="secretKey"
              type="password"
              placeholder="SK-xxxxxxxxxxxxxxxx"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              required
              disabled={loading}
            />
            <span className="form-hint">Введите ваш секретный ключ</span>
          </div>

          {error && (
            <div className="error-message">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? (
              <>
                <div className="spinner-small"></div>
                Вход...
              </>
            ) : (
              'Войти'
            )}
          </button>
        </form>

        <div className="login-info">
          <p>
            <strong>Тестовые аккаунты:</strong>
          </p>
          <ul>
            <li>Survers_NeFam - SK-8f3e9a2b4c6d1e7f9a0b3c5d8e1f4a7b</li>
            <li>Egorka_Ozon - SK-2d7a9e4f1b8c3d5e6f0a2b4c7d9e1f3a</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Login;
