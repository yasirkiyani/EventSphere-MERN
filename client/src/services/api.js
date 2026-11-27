import axios from 'axios';

// API origin without trailing slash. Empty in dev -> use the Vite '/api' proxy.
export const apiOrigin = () => (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

// Socket.IO origin: VITE_SOCKET_URL wins, falls back to VITE_API_URL.
export const socketOrigin = () =>
  (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const apiBase = () => {
  const origin = apiOrigin();
  return origin ? `${origin}/api` : '/api';
};

const api = axios.create({
  baseURL: apiBase(),
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
