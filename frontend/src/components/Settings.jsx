import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { validateNickname, validateAvatarUrl, sanitizeInput, containsSqlInjection } from '../utils/validation';
import './Settings.css';

const Settings = ({ user, setUser, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [nickname, setNickname] = useState(user?.nickname || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [theme, setTheme] = useState(user?.theme || 'dark');
  const [secretKey, setSecretKey] = useState('');
  const [showSecretKey, setShowSecretKey] = useState(false);

  useEffect(() => {
    if (user) {
      setNickname(user.nickname);
      setAvatarUrl(user.avatar_url);
      setTheme(user.theme);
    }
  }, [user]);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Валидация никнейма
    if (!validateNickname(nickname)) {
      showMessage('error', 'Неверный формат никнейма. Используйте формат: Nick_Name');
      setLoading(false);
      return;
    }

    // Валидация URL аватара
    if (avatarUrl && !validateAvatarUrl(avatarUrl)) {
      showMessage('error', 'Недопустимый URL аватара');
      setLoading(false);
      return;
    }

    // Проверка на SQL инъекции
    if (containsSqlInjection(nickname) || containsSqlInjection(avatarUrl)) {
      showMessage('error', 'Обнаружены недопустимые символы');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/auth/profile`,
        {
          nickname: sanitizeInput(nickname),
          avatar_url: avatarUrl, // URL не санитизируем, только валидируем
          theme
        },
        getAuthHeaders()
      );

      setUser(response.data);
      localStorage.setItem('user', JSON.stringify(response.data));

      // Применяем тему
      document.documentElement.setAttribute('data-theme', theme);

      showMessage('success', 'Профиль успешно обновлен!');
    } catch (err) {
      showMessage('error', err.response?.data || 'Ошибка обновления профиля');
    } finally {
      setLoading(false);
    }
  };

  const handleGetSecretKey = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/auth/secret-key`,
        getAuthHeaders()
      );
      setSecretKey(response.data.secret_key);
      setShowSecretKey(true);
    } catch (err) {
      showMessage('error', 'Ошибка получения секретного ключа');
    }
  };

  const handleRegenerateKey = async () => {
    if (!confirm('Вы уверены? Старый ключ перестанет работать!')) {
      return;
    }

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/auth/regenerate-key`,
        {},
        getAuthHeaders()
      );
      setSecretKey(response.data.secret_key);
      setShowSecretKey(true);
      showMessage('success', 'Новый ключ сгенерирован! Сохраните его.');
    } catch (err) {
      showMessage('error', 'Ошибка генерации ключа');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showMessage('success', 'Скопировано в буфер обмена!');
  };

  const handleLogoutClick = () => {
    onLogout();
  };

  return (
    <div className="settings">
      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>Меню</h2>
          <button className="close-sidebar" onClick={() => setSidebarOpen(false)}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <nav className="sidebar-nav">
          <div onClick={() => { navigate('/'); setSidebarOpen(false); }} className={`sidebar-item ${location.pathname === '/' ? 'active' : ''}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Логи
          </div>
          <div onClick={() => { navigate('/statistics'); setSidebarOpen(false); }} className={`sidebar-item ${location.pathname === '/statistics' ? 'active' : ''}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="20" x2="12" y2="10"/>
              <line x1="18" y1="20" x2="18" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="16"/>
            </svg>
            Статистика
          </div>
          <div onClick={() => { navigate('/settings'); setSidebarOpen(false); }} className={`sidebar-item ${location.pathname === '/settings' ? 'active' : ''}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 1v6m0 6v6"/>
            </svg>
            Настройки
          </div>
        </nav>
      </div>

      {/* Overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      {/* Main Content */}
      <div className="main-content">
        <header className="log-header">
          <div className="header-content">
            <button className="menu-btn" onClick={() => setSidebarOpen(true)}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <div className="header-logo">
              <img src="https://arz-wiki.ru/wp-content/uploads/2024/05/logo_icon.c39d536b-min-1.png.webp" alt="Arizona RP" />
            </div>
            <h1>Настройки</h1>
          </div>
        </header>

        <div className="settings-container">
          {message.text && (
            <div className={`message ${message.type}`}>
              {message.type === 'success' ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              )}
              {message.text}
            </div>
          )}

          {/* Профиль */}
          <div className="settings-section">
            <h2>Профиль</h2>
            <form onSubmit={handleUpdateProfile} className="settings-form">
              <div className="form-group">
                <label>Аватар</label>
                <div className="avatar-preview">
                  <img src={avatarUrl} alt="Avatar" />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="avatarUrl">URL аватара</label>
                <input
                  id="avatarUrl"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>

              <div className="form-group">
                <label htmlFor="nickname">Никнейм</label>
                <input
                  id="nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Nick_Name"
                  required
                />
                <span className="form-hint">Формат: Nick_Name</span>
              </div>

              <div className="form-group">
                <label>Тема</label>
                <div className="theme-selector">
                  <button
                    type="button"
                    className={`theme-option ${theme === 'dark' ? 'active' : ''}`}
                    onClick={() => setTheme('dark')}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                    </svg>
                    Тёмная
                  </button>
                  <button
                    type="button"
                    className={`theme-option ${theme === 'light' ? 'active' : ''}`}
                    onClick={() => setTheme('light')}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="5"/>
                      <line x1="12" y1="1" x2="12" y2="3"/>
                      <line x1="12" y1="21" x2="12" y2="23"/>
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                      <line x1="1" y1="12" x2="3" y2="12"/>
                      <line x1="21" y1="12" x2="23" y2="12"/>
                      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                    </svg>
                    Светлая
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Сохранение...' : 'Сохранить изменения'}
              </button>
            </form>
          </div>

          {/* Секретный ключ */}
          <div className="settings-section">
            <h2>Секретный ключ</h2>
            <div className="key-section">
              <p className="key-description">
                Секретный ключ используется для авторизации. После выхода вам потребуется новый ключ для входа.
              </p>

              <div className="key-actions">
                <button onClick={handleGetSecretKey} className="btn-secondary">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  Посмотреть текущий ключ
                </button>

                <button onClick={handleRegenerateKey} className="btn-warning">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10"/>
                    <polyline points="1 20 1 14 7 14"/>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                  </svg>
                  Сгенерировать новый ключ
                </button>
              </div>

              {showSecretKey && secretKey && (
                <div className="secret-key-display">
                  <code>{secretKey}</code>
                  <button onClick={() => copyToClipboard(secretKey)} className="btn-copy">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Выход */}
          <div className="settings-section">
            <h2>Выход</h2>
            <p className="logout-description">
              При выходе вам потребуется новый секретный ключ для повторного входа.
            </p>
            <button onClick={handleLogoutClick} className="btn-danger">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Выйти из аккаунта
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
