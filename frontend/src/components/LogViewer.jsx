import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import { API_BASE_URL } from '../config';
import ProfileDropdown from './ProfileDropdown';
import './LogViewer.css';

const LogViewer = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };
  };

  // Функция парсинга лога для извлечения информации о транзакции
  const parseLog = (textlog) => {
    // Формат: [19:45:10] Kevin_Klemm купил "Опыт депозита (4 шт.)" за $1040000
    const buyPattern = /купил.*за \$(\d+)/;
    const sellPattern = /продал.*за \$(\d+)/;

    const buyMatch = textlog.match(buyPattern);
    const sellMatch = textlog.match(sellPattern);

    if (buyMatch) {
      return { type: 'buy', amount: parseInt(buyMatch[1]) };
    } else if (sellMatch) {
      return { type: 'sell', amount: parseInt(sellMatch[1]) };
    }

    return null;
  };

  const filteredLogs = useMemo(() => {
    if (!searchTerm) return logs;
    const searchLower = searchTerm.toLowerCase();
    return logs.filter(log =>
      log.nickname?.toLowerCase().includes(searchLower) ||
      log.textlog?.toLowerCase().includes(searchLower)
    );
  }, [logs, searchTerm]);

  // Вычисление накопительной статистики
  const calculateCumulativeStats = useMemo(() => {
    const stats = [];
    let totalSold = 0;
    let totalBought = 0;

    // Обрабатываем логи в обратном порядке (от старых к новым)
    const reversedLogs = [...filteredLogs].reverse();

    reversedLogs.forEach((log) => {
      const parsed = parseLog(log.textlog);

      if (parsed) {
        if (parsed.type === 'sell') {
          totalSold += parsed.amount;
        } else if (parsed.type === 'buy') {
          totalBought += parsed.amount;
        }
      }

      stats.push({
        logId: log.id,
        totalSold,
        totalBought
      });
    });

    // Возвращаем в исходном порядке
    return stats.reverse();
  }, [filteredLogs]);

  const fetchLogs = async (date = '') => {
    // Убираем setLoading при обновлении, чтобы избежать мигания
    const isInitialLoad = logs.length === 0;
    if (isInitialLoad) {
      setLoading(true);
    }

    setError(null);
    try {
      const url = date
        ? `${API_BASE_URL}/api/logs?date=${date}`
        : `${API_BASE_URL}/api/logs`;

      const response = await axios.get(url, getAuthHeaders());
      setLogs(response.data || []);
    } catch (err) {
      setError('Ошибка загрузки логов: ' + err.message);
      setLogs([]);
    } finally {
      if (isInitialLoad) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(() => {
      fetchLogs(selectedDate);
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedDate]);

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setLoading(true);
    fetchLogs(e.target.value);
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchLogs(selectedDate);
  };

  const handleDeleteLog = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить этот лог?')) {
      return;
    }

    try {
      await axios.delete(`${API_BASE_URL}/api/logs/delete?id=${id}`, getAuthHeaders());
      setLogs(logs.filter(log => log.id !== id));
    } catch (err) {
      alert('Ошибка удаления лога: ' + err.message);
    }
  };

  const handleCopyLog = (log) => {
    const logTime = extractTime(log.textlog);
    const text = logTime ? `[${logTime}] ${removeTimeFromText(log.textlog)}` : log.textlog;

    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const extractTime = (text) => {
    const timeMatch = text.match(/\[(\d{2}:\d{2}:\d{2})\]/);
    return timeMatch ? timeMatch[1] : null;
  };

  const removeTimeFromText = (text) => {
    return text.replace(/\[\d{2}:\d{2}:\d{2}\]\s*/, '');
  };

  const formatDate = (dateString) => {
    if (!dateString) {
      return '';
    }

    const isoMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const [, year, month, day] = isoMatch;
      return `${day}.${month}.${year}`;
    }

    try {
      return format(new Date(dateString), 'dd.MM.yyyy');
    } catch {
      return dateString;
    }
  };

  return (
    <div className="log-viewer">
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
          <div
            onClick={() => { navigate('/'); setSidebarOpen(false); }}
            className={`sidebar-item ${location.pathname === '/' ? 'active' : ''}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            Логи
          </div>
          <div
            onClick={() => { navigate('/statistics'); setSidebarOpen(false); }}
            className={`sidebar-item ${location.pathname === '/statistics' ? 'active' : ''}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="20" x2="12" y2="10"/>
              <line x1="18" y1="20" x2="18" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="16"/>
            </svg>
            Статистика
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
              <img
                src="https://arz-wiki.ru/wp-content/uploads/2024/05/logo_icon.c39d536b-min-1.png.webp"
                alt="Arizona RP"
              />
            </div>
            <h1>Arizona Logger</h1>
            <div className="header-right">
              <ProfileDropdown user={user} onLogout={onLogout} />
            </div>
          </div>
        </header>

      <div className="controls">
        <div className="controls-left">
          <div className="control-group">
            <label htmlFor="date-filter">Дата</label>
            <input
              id="date-filter"
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="date-input"
            />
          </div>

          <div className="control-group">
            <label htmlFor="search">Поиск</label>
            <input
              id="search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Поиск по никнейму или тексту..."
              className="search-input"
            />
          </div>
        </div>

        <button onClick={handleRefresh} className="refresh-btn">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
          </svg>
          Обновить
        </button>
      </div>

      {loading && logs.length === 0 && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Загрузка логов...</p>
        </div>
      )}

      {error && (
        <div className="error">
          <div>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        </div>
      )}

      {!loading && !error && filteredLogs.length === 0 && logs.length === 0 && (
        <div className="no-logs">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
          <p>Логи не найдены</p>
        </div>
      )}

      {filteredLogs.length > 0 && (
        <div className="logs-container">
          {filteredLogs.map((log, index) => {
            const logTime = extractTime(log.textlog);
            const cleanText = removeTimeFromText(log.textlog);
            const cumulativeStats = calculateCumulativeStats[index];

            return (
              <div key={log.id} className="log-card">
                <div className="log-header-row">
                  <div className="log-nickname">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    {log.nickname || 'Система'}
                  </div>
                  <div className="log-time">
                    {formatDate(log.created_at)}
                    {logTime && <span className="log-time-badge">{logTime}</span>}
                  </div>
                </div>
                <div className="log-content">{cleanText}</div>
                {cumulativeStats && (
                  <div className="log-cumulative-stats">
                    <div className="cumulative-stat sold">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                      </svg>
                      <span>Продали за день: ${cumulativeStats.totalSold.toLocaleString()}</span>
                    </div>
                    <div className="cumulative-stat bought">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
                        <polyline points="17 6 23 6 23 12"/>
                      </svg>
                      <span>Скупили за сегодня: ${cumulativeStats.totalBought.toLocaleString()}</span>
                    </div>
                  </div>
                )}
                <div className="log-footer">
                  <div className="log-id">ID: {log.id}</div>
                  <div className="log-actions">
                    <button
                      className={`log-action-btn copy-btn ${copiedId === log.id ? 'copied' : ''}`}
                      onClick={() => handleCopyLog(log)}
                      title="Копировать"
                    >
                      {copiedId === log.id ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                      )}
                    </button>
                    <button
                      className="log-action-btn delete-btn"
                      onClick={() => handleDeleteLog(log.id)}
                      title="Удалить"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        <line x1="10" y1="11" x2="10" y2="17"/>
                        <line x1="14" y1="11" x2="14" y2="17"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

        {!loading && filteredLogs.length === 0 && logs.length > 0 && (
          <div className="no-logs">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <p>Ничего не найдено по запросу</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogViewer;
