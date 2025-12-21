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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const fetchLogs = async (date = '') => {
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

  const handleDeleteLog = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить этот лог?')) {
      return;
    }

    try {
      await axios.delete(`http://localhost:8080/api/logs/delete?id=${id}`);
      setLogs(logs.filter(log => log.id !== id));
    } catch (err) {
      alert('Ошибка удаления лога: ' + err.message);
    }
  };

  const handleCopyLog = (log) => {
    const logTime = extractTime(log.textlog);
    const text = logTime ? `[${logTime}]  ${removeTimeFromText(log.textlog)}` : log.textlog;

    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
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
