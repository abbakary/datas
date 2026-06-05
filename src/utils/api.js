import axios from "axios";
import { PUBLIC_API_BASE as API_BASE } from "./publicApiBase";
export { PUBLIC_API_BASE } from "./publicApiBase";

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("dali-token") || sessionStorage.getItem("dali-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
