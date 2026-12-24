import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
export const TOKEN_STORAGE_KEY = 'uni_portal_token';

let unauthorizedHandler = null;

export function getStoredToken() {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
        return null;
    }
}

export function setStoredToken(token) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
        return;
    }
}

export function clearStoredToken() {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
        return;
    }
}

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

apiClient.interceptors.request.use(
    (config) => {
        const token = getStoredToken();
        if (token) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const requestUrl = error?.config?.url || '';
        const isLoginRequest = requestUrl.includes('/auth/login');

        if (status === 401 && !isLoginRequest) {
            clearStoredToken();
            if (typeof unauthorizedHandler === 'function') {
                unauthorizedHandler();
            }
        }

        return Promise.reject(error);
    }
);

export const apiService = {
    getCaptcha: async () => {
        const response = await apiClient.get('/auth/captcha');
        return response.data;
    },

    login: async ({ username, password, captcha_id, captcha_code }) => {
        const response = await apiClient.post('/auth/login', {
            username,
            password,
            captcha_id,
            captcha_code,
        });
        return response.data;
    },

    getMe: async () => {
        const response = await apiClient.get('/auth/me');
        return response.data;
    },

    changeUsername: async (new_username) => {
        const response = await apiClient.patch('/auth/me/username', {
            new_username,
        });
        return response.data;
    },

    changePassword: async ({ current_password, new_password }) => {
        const response = await apiClient.patch('/auth/me/password', {
            current_password,
            new_password,
        });
        return response.data;
    },

    searchProcedures: async (query) => {
        const response = await apiClient.get('/procedures/search', {
            params: { q: query },
        });
        return response.data;
    },

    getCategories: async () => {
        const response = await apiClient.get('/procedures/categories');
        return response.data;
    },

    getTrendingProcedures: async (season = null) => {
        const config = season ? { params: { season } } : {};
        const response = await apiClient.get('/procedures/trending', config);
        return response.data;
    },

    getProceduresByCategory: async (categoryName) => {
        const encodedCategory = encodeURIComponent(categoryName);
        const response = await apiClient.get(`/procedures/category/${encodedCategory}`);
        return response.data;
    },

    getProcedureById: async (id) => {
        const response = await apiClient.get(`/procedures/${id}`);
        return response.data;
    },

    getProcedureReports: async (procedureId) => {
        const response = await apiClient.get(`/reports/procedure/${procedureId}`);
        return response.data;
    },

    getMyReports: async () => {
        const response = await apiClient.get('/reports/my');
        return response.data;
    },

    createReport: async (payload) => {
        const response = await apiClient.post('/reports/', payload);
        return response.data;
    },

    getBookmarks: async () => {
        const response = await apiClient.get('/bookmarks/');
        return response.data;
    },

    addBookmark: async (procedureId) => {
        const response = await apiClient.post(`/bookmarks/${procedureId}`);
        return response.data;
    },

    removeBookmark: async (procedureId) => {
        await apiClient.delete(`/bookmarks/${procedureId}`);
    },
};