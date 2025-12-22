import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import axios from 'axios'
import { API_BASE_URL } from './config'
import Login from './components/Login'
import LogViewer from './components/LogViewer'
import Statistics from './components/Statistics'
import Settings from './components/Settings'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Проверка авторизации при загрузке
  useEffect(() => {
    checkAuth()

    // Применяем сохраненную тему
    const savedTheme = user?.theme || localStorage.getItem('theme') || 'dark'
    document.documentElement.setAttribute('data-theme', savedTheme)
  }, [])

  // Автообновление access token каждые 2.5 минуты
  useEffect(() => {
    if (!user) return

    const refreshInterval = setInterval(() => {
      refreshAccessToken()
    }, 150000) // 2.5 минуты (токен живёт 3 минуты)

    return () => clearInterval(refreshInterval)
  }, [user])

  // Также обновляем токен при активности пользователя
  useEffect(() => {
    if (!user) return

    const handleUserActivity = () => {
      const lastRefresh = localStorage.getItem('last_token_refresh')
      const now = Date.now()

      // Если прошло больше 2 минут с последнего обновления
      if (!lastRefresh || now - parseInt(lastRefresh) > 120000) {
        refreshAccessToken()
      }
    }

    window.addEventListener('click', handleUserActivity)
    window.addEventListener('keydown', handleUserActivity)

    return () => {
      window.removeEventListener('click', handleUserActivity)
      window.removeEventListener('keydown', handleUserActivity)
    }
  }, [user])

  // Применение темы при изменении пользователя
  useEffect(() => {
    if (user?.theme) {
      document.documentElement.setAttribute('data-theme', user.theme)
      localStorage.setItem('theme', user.theme)
    }
  }, [user?.theme])

  const checkAuth = async () => {
    const token = localStorage.getItem('access_token')
    const savedUser = localStorage.getItem('user')

    if (!token || !savedUser) {
      setLoading(false)
      return
    }

    try {
      // Проверяем валидность токена
      const response = await axios.get(`${API_BASE_URL}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      setUser(response.data)
    } catch (error) {
      // Если access token истек, пытаемся обновить
      if (error.response?.status === 401) {
        await refreshAccessToken()
      } else {
        handleLogout()
      }
    } finally {
      setLoading(false)
    }
  }

  const refreshAccessToken = async () => {
    const refreshToken = localStorage.getItem('refresh_token')

    if (!refreshToken) {
      handleLogout()
      return
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
        refresh_token: refreshToken
      })

      localStorage.setItem('access_token', response.data.access_token)
      localStorage.setItem('last_token_refresh', Date.now().toString())

      // Обновляем данные пользователя
      const userResponse = await axios.get(`${API_BASE_URL}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${response.data.access_token}` }
      })

      setUser(userResponse.data)
      localStorage.setItem('user', JSON.stringify(userResponse.data))
    } catch (error) {
      // Refresh token истек (30 дней прошло) - только тогда выходим
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout()
      }
      // Иначе просто логируем ошибку, но НЕ выходим
      console.error('Token refresh error:', error)
    }
  }

  const handleLoginSuccess = (userData) => {
    setUser(userData)
  }

  const handleLogout = async () => {
    const token = localStorage.getItem('access_token')

    if (token) {
      try {
        await axios.post(`${API_BASE_URL}/api/auth/logout`, {}, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      } catch (error) {
        console.error('Logout error:', error)
      }
    }

    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    setUser(null)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Загрузка...</p>
      </div>
    )
  }

  return (
    <Router>
      <div className="app">
        {!user ? (
          <Login onLoginSuccess={handleLoginSuccess} />
        ) : (
          <Routes>
            <Route path="/" element={<LogViewer user={user} onLogout={handleLogout} />} />
            <Route path="/statistics" element={<Statistics user={user} onLogout={handleLogout} />} />
            <Route path="/settings" element={<Settings user={user} setUser={setUser} onLogout={handleLogout} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </div>
    </Router>
  )
}

export default App
