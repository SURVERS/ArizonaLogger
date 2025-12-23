import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import ProfileDropdown from './ProfileDropdown';
import './Statistics.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Statistics = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [productStats, setProductStats] = useState([]);
  const [earnings, setEarnings] = useState({ daily: 0, weekly: 0 });
  const [weeklyBreakdown, setWeeklyBreakdown] = useState({ days: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [transactionType, setTransactionType] = useState(''); // '', 'buy', 'sell'
  const [sortBy, setSortBy] = useState('sales'); // 'sales' или 'revenue'
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };
  };

  const fetchStatistics = async (date = '', type = '', sort = 'sales') => {
    setLoading(true);
    setError(null);

    try {
      let productsUrl = `${API_BASE_URL}/api/statistics/products?`;
      const params = [];

      if (date) params.push(`date=${date}`);
      if (type) params.push(`type=${type}`);
      if (sort) params.push(`sort=${sort}`);

      productsUrl += params.join('&');

      const authHeaders = getAuthHeaders();

      let earningsUrl = `${API_BASE_URL}/api/statistics/earnings`;
      let weeklyUrl = `${API_BASE_URL}/api/statistics/weekly-breakdown`;

      if (type) {
        earningsUrl += `?type=${type}`;
        weeklyUrl += `?type=${type}`;
      }

      const [productsRes, earningsRes, weeklyRes] = await Promise.all([
        axios.get(productsUrl, authHeaders),
        axios.get(earningsUrl, authHeaders),
        axios.get(weeklyUrl, authHeaders)
      ]);

      setProductStats(productsRes.data || []);
      setEarnings(earningsRes.data || { daily: 0, weekly: 0 });
      setWeeklyBreakdown(weeklyRes.data || { days: [] });
    } catch (err) {
      setError('Ошибка загрузки статистики: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics(selectedDate, transactionType, sortBy);
  }, [selectedDate, transactionType, sortBy]);

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const handleTypeChange = (e) => {
    setTransactionType(e.target.value);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('₽', '$');
  };

  return (
    <div className="statistics">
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

        <div className="stats-header">
          <h2>Статистика {transactionType === 'sell' ? 'продаж' : transactionType === 'buy' ? 'покупок' : 'продаж и покупок'}</h2>
          <div className="stats-controls">
            <div className="control-group">
              <label htmlFor="transaction-type">Тип</label>
              <select
                id="transaction-type"
                value={transactionType}
                onChange={handleTypeChange}
                className="select-input"
              >
                <option value="">Все</option>
                <option value="sell">Продажи</option>
                <option value="buy">Покупки</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="sort-by">Сортировка</label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={handleSortChange}
                className="select-input"
              >
                <option value="sales">По количеству</option>
                <option value="revenue">По {transactionType === 'buy' ? 'затратам' : 'выручке'}</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="stats-date-filter">Дата</label>
              <input
                id="stats-date-filter"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="date-input"
              />
            </div>
          </div>
        </div>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Загрузка статистики...</p>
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

      {!loading && !error && (
        <>
          {/* Карточки заработка */}
          <div className="earnings-cards">
            <div className="earnings-card daily">
              <div className="card-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                </svg>
              </div>
              <div className="card-content">
                <h3>{transactionType === 'buy' ? 'Потрачено за сегодня' : 'Заработок за день'}</h3>
                <p className="amount">{formatCurrency(earnings.daily)}</p>
              </div>
            </div>

            <div className="earnings-card weekly">
              <div className="card-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
              </div>
              <div className="card-content">
                <h3>{transactionType === 'buy' ? 'Потрачено за неделю' : 'Заработок за неделю'}</h3>
                <p className="amount">{formatCurrency(earnings.weekly)}</p>
              </div>
            </div>
          </div>

          {/* Статистика по дням недели */}
          <div className="weekly-breakdown-container">
            <h3>Заработок по дням текущей недели</h3>
            <div className="weekly-breakdown">
              {weeklyBreakdown.days.map((day, index) => (
                <div key={index} className="day-card">
                  <div className="day-name">{day.day_name}</div>
                  <div className="day-date">{new Date(day.day).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}</div>
                  <div className="day-earnings">{formatCurrency(day.earnings)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Графики */}
          <div className="charts-container">
            <div className="chart-card">
              <h3>Топ 10 товаров по {transactionType === 'buy' ? 'затратам' : transactionType === 'sell' ? 'выручке' : sortBy === 'revenue' ? 'выручке' : 'продажам'}</h3>
              <div className="chart-wrapper">
                <Bar
                  data={{
                    labels: productStats.slice(0, 10).map(p => p.product_name),
                    datasets: [
                      {
                        label: sortBy === 'revenue' ? (transactionType === 'buy' ? 'Затраты ($)' : 'Выручка ($)') : 'Количество транзакций',
                        data: productStats.slice(0, 10).map(p => sortBy === 'revenue' ? p.total_revenue : p.total_sales),
                        backgroundColor: 'rgba(220, 38, 38, 0.6)',
                        borderColor: 'rgba(220, 38, 38, 1)',
                        borderWidth: 1,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: true,
                        labels: {
                          color: '#e5e7eb',
                          font: {
                            size: 12
                          }
                        }
                      },
                      tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        titleColor: '#fff',
                        bodyColor: '#e5e7eb',
                        borderColor: 'rgba(220, 38, 38, 0.5)',
                        borderWidth: 1,
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          color: '#9ca3af',
                          font: {
                            size: 11
                          }
                        },
                        grid: {
                          color: 'rgba(75, 85, 99, 0.3)',
                        }
                      },
                      x: {
                        ticks: {
                          color: '#9ca3af',
                          font: {
                            size: 10
                          },
                          maxRotation: 45,
                          minRotation: 45
                        },
                        grid: {
                          display: false
                        }
                      }
                    }
                  }}
                />
              </div>
            </div>

            <div className="chart-card">
              <h3>Распределение по товарам (топ 5)</h3>
              <div className="chart-wrapper doughnut">
                <Doughnut
                  data={{
                    labels: productStats.slice(0, 5).map(p => p.product_name),
                    datasets: [
                      {
                        label: sortBy === 'revenue' ? 'Выручка' : 'Транзакции',
                        data: productStats.slice(0, 5).map(p => sortBy === 'revenue' ? p.total_revenue : p.total_sales),
                        backgroundColor: [
                          'rgba(220, 38, 38, 0.8)',
                          'rgba(37, 99, 235, 0.8)',
                          'rgba(234, 179, 8, 0.8)',
                          'rgba(34, 197, 94, 0.8)',
                          'rgba(168, 85, 247, 0.8)',
                        ],
                        borderColor: [
                          'rgba(220, 38, 38, 1)',
                          'rgba(37, 99, 235, 1)',
                          'rgba(234, 179, 8, 1)',
                          'rgba(34, 197, 94, 1)',
                          'rgba(168, 85, 247, 1)',
                        ],
                        borderWidth: 2,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: {
                          color: '#e5e7eb',
                          font: {
                            size: 11
                          },
                          padding: 10,
                          boxWidth: 15
                        }
                      },
                      tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        titleColor: '#fff',
                        bodyColor: '#e5e7eb',
                        borderColor: 'rgba(220, 38, 38, 0.5)',
                        borderWidth: 1,
                      }
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {/* Таблица топ товаров */}
          <div className="products-table-container">
            <h3>Топ {transactionType === 'buy' ? 'покупаемых' : transactionType === 'sell' ? 'продаваемых' : 'популярных'} товаров</h3>
            {productStats.length === 0 ? (
              <div className="no-stats">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <p>Нет данных {transactionType === 'buy' ? 'о покупках' : transactionType === 'sell' ? 'о продажах' : ''}</p>
              </div>
            ) : (
              <div className="products-table">
                <div className="table-header">
                  <div className="th rank">#</div>
                  <div className="th product-name">Название товара</div>
                  <div className="th quantity">Количество</div>
                  <div className="th sales">Транзакций</div>
                  <div className="th revenue">{transactionType === 'buy' ? 'Затраты' : 'Выручка'}</div>
                </div>
                <div className="table-body">
                  {productStats.map((product, index) => (
                    <div key={index} className={`table-row ${index < 3 ? 'top-' + (index + 1) : ''}`}>
                      <div className="td rank">
                        {index < 3 ? (
                          <span className="medal">
                            {index === 0 && '🥇'}
                            {index === 1 && '🥈'}
                            {index === 2 && '🥉'}
                          </span>
                        ) : (
                          <span className="rank-number">{index + 1}</span>
                        )}
                      </div>
                      <div className="td product-name">{product.product_name}</div>
                      <div className="td quantity">
                        <span className="quantity-text">{product.total_quantity}</span>
                      </div>
                      <div className="td sales">
                        <span className="badge sales-badge">{product.total_sales}</span>
                      </div>
                      <div className="td revenue">
                        <span className="amount-text">{formatCurrency(product.total_revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
      </div>
    </div>
  );
};

export default Statistics;
