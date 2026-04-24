import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

const apiKey = import.meta.env.VITE_API_KEY;
if (apiKey) {
    api.defaults.headers.common["x-api-key"] = apiKey;
}

export default api;
