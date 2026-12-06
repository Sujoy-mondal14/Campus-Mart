import axios from 'axios';
import { account } from '../lib/appwrite';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || ''}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// Mitigation 4: In-memory JWT cache with proactive refresh before 15-min Appwrite JWT expiry
let cachedJwt = null;
let jwtExpiresAt = 0;
let refreshPromise = null;
const JWT_TTL_MS = 14 * 60 * 1000;

export function clearJwtCache() {
  cachedJwt = null;
  jwtExpiresAt = 0;
  refreshPromise = null;
}

async function getValidJwt(forceRefresh = false) {
  if (!forceRefresh && cachedJwt && Date.now() < jwtExpiresAt) {
    return cachedJwt;
  }
  if (!refreshPromise) {
    refreshPromise = account
      .createJWT()
      .then((res) => {
        cachedJwt = res.jwt;
        jwtExpiresAt = Date.now() + JWT_TTL_MS;
        return cachedJwt;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use(async (config) => {
  if (config.skipAuth) return config;
  try {
    const token = await getValidJwt(false);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Public endpoints proceed unauthenticated if no Appwrite session exists
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // Mitigation 4: Refresh JWT once and retry on 401
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !originalRequest.skipAuth) {
      originalRequest._retry = true;
      clearJwtCache();
      try {
        const freshToken = await getValidJwt(true);
        originalRequest.headers.Authorization = `Bearer ${freshToken}`;
        return api(originalRequest);
      } catch {
        clearJwtCache();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
