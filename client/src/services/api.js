import axios from 'axios';

const apiBase = () => {
  // __API_URL__ is injected by Vite define; falls back to '/api' (dev proxy / same-origin)
  const base = globalThis.__API_URL__ || '';
  return base ? `${base}/api` : '/api';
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
