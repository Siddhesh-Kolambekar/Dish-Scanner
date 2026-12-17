import axios from "axios";

import { BACKEND_URL } from "./config";
import { getAuthToken } from "./storage";

// Single axios instance shared by every API call. The auth token is read
// on each request so it is never stale after login or logout.
/**
 * Shared axios instance for all API calls. The auth token is read on each
 * request, so it is never stale after login or logout.
 *
 * @type {import("axios").AxiosInstance}
 */
const apiClient = axios.create({ baseURL: BACKEND_URL });

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default apiClient;
