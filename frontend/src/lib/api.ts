import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  timeout: 20000,
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error('[API Error]', err?.response?.data || err.message);
    return Promise.reject(err);
  }
);

export default API;
