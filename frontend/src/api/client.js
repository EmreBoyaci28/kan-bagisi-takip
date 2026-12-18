import axios from 'axios';

export const TOKEN_KEY = 'kbt_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthRequest =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthRequest && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(
  error,
  fallback = 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.'
) {
  const data = error.response?.data;
  if (!data) {
    if (error.message === 'Network Error') {
      return 'Sunucuya ulaşılamıyor. Backend sunucusunun çalıştığından emin olun.';
    }
    return fallback;
  }

  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((item) => item.message).filter(Boolean).join(' ');
  }

  return data.message || fallback;
}

export default api;