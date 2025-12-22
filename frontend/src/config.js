// API Configuration
const env = import.meta.env.VITE_ENV || 'test';

const API_URLS = {
  test: import.meta.env.VITE_BACKEND_URL_TEST || 'http://localhost:8080',
  production: import.meta.env.VITE_BACKEND_URL_PRODUCTION || 'http://91.201.41.66:8080'
};

export const API_BASE_URL = API_URLS[env];

// Выводим информацию о конфигурации в консоль (только в dev режиме)
if (import.meta.env.DEV) {
  console.log('🔧 Arizona Logger - Frontend Config');
  console.log(`📍 Environment: ${env}`);
  console.log(`🌐 API URL: ${API_BASE_URL}`);
}
