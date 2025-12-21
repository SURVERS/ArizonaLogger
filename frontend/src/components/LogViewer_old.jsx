import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import './LogViewer.css';

const LogViewer = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async (date = '') => {
    // Убираем setLoading при обновлении, чтобы избежать мигания
    const isInitialLoad = logs.length === 0;
    if (isInitialLoad) {
      setLoading(true);
    }

    setError(null);
    try {
      const url = date
        ? `http://localhost:8080/api/logs?date=${date}`
        : 'http://localhost:8080/api/logs';

      const response = await axios.get(url);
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

  const filteredLogs = useMemo(() => {
    if (!searchTerm) return logs;
    const searchLower = searchTerm.toLowerCase();
    return logs.filter(log =>
      log.nickname?.toLowerCase().includes(searchLower) ||
      log.textlog?.toLowerCase().includes(searchLower)
    );
  }, [logs, searchTerm]);

  const extractTime = (text) => {
    const timeMatch = text.match(/\[(\d{2}:\d{2}:\d{2})\]/);
    return timeMatch ? timeMatch[1] : null;
  };

  const removeTimeFromText = (text) => {
    return text.replace(/\[\d{2}:\d{2}:\d{2}\]\s*/, '');
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'dd.MM.yyyy');
    } catch {
      return dateString;
    }
  };

  return (
    <div className="log-viewer">
      <header className="log-header">
        <div className="header-content">
          <div className="header-logo">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h1>Arizona Logger</h1>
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
          {filteredLogs.map((log) => {
            const logTime = extractTime(log.textlog);
            const cleanText = removeTimeFromText(log.textlog);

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
                <div className="log-id">ID: {log.id}</div>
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
  );
};

export default LogViewer;
