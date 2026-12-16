import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:5000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 5000, // 5 second timeout so it doesn't spin forever
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("novacare_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
