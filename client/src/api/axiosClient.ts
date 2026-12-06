import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const TOKEN_KEY = 'hemocare_token';
export const USER_KEY = 'hemocare_user';

// Use local Django backend during `vite dev`, and Render production API in built bundles (unless VITE_API_URL overrides it)
const getApiBaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL;
  const fallback = import.meta.env.DEV
    ? 'http://127.0.0.1:8000'
    : 'https://hemocare-django.onrender.com';
  const base = (envUrl && typeof envUrl === 'string' && envUrl.trim().length > 0)
    ? envUrl.trim().replace(/\/+$/, '')
    : fallback;
  return base.endsWith('/api') ? base : `${base}/api`;
};
const axiosClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Automatically inject JWT Bearer token
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle 401 Unauthorized globally
axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        console.warn('Session expired or unauthorized. Logging out...');
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
