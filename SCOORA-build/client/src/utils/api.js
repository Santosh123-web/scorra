import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const accounts = JSON.parse(localStorage.getItem('scorra_accounts') || '[]');
  const activeId = localStorage.getItem('scorra_active');
  const active = accounts.find(a => a.user?.id === activeId) || accounts[0];
  if (active?.accessToken) {
    config.headers.Authorization = `Bearer ${active.accessToken}`;
  }
  return config;
});

// Auto-refresh on 401
let isRefreshing = false;
let failQueue = [];

const processQueue = (error, token = null) => {
  failQueue.forEach(p => error ? p.reject(error) : p.resolve(token));
  failQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failQueue.push({ resolve, reject });
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }
      original._retry = true;
      isRefreshing = true;

      try {
        const accounts = JSON.parse(localStorage.getItem('scorra_accounts') || '[]');
        const activeId = localStorage.getItem('scorra_active');
        const activeIdx = accounts.findIndex(a => a.user?.id === activeId);
        const active = accounts[activeIdx];

        if (!active?.refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post('/api/auth/refresh', { refreshToken: active.refreshToken });
        accounts[activeIdx] = { ...active, accessToken: data.accessToken, refreshToken: data.refreshToken };
        localStorage.setItem('scorra_accounts', JSON.stringify(accounts));

        processQueue(null, data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (err) {
        processQueue(err, null);
        // Force logout
        localStorage.removeItem('scorra_accounts');
        localStorage.removeItem('scorra_active');
        window.location.href = '/login';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
