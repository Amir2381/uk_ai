import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const apiService = {
    searchProcedures: async (query) => {
        try {
            const response = await apiClient.get('/procedures/search', {
                params: { q: query },
            });
            return response.data;
        } catch (error) {
            console.error('Error fetching search results:', error);
            throw error;
        }
    },

    getCategories: async () => {
        try {
            const response = await apiClient.get('/procedures/categories');
            return response.data;
        } catch (error) {
            console.error('Error fetching categories:', error);
            throw error;
        }
    },

    getTrendingProcedures: async (season = null) => {
        try {
            const config = season ? { params: { season } } : {};
            const response = await apiClient.get('/procedures/trending', config);
            return response.data;
        } catch (error) {
            console.error('Error fetching trending procedures:', error);
            throw error;
        }
    },

    getProceduresByCategory: async (categoryName) => {
        try {
            const encodedCategory = encodeURIComponent(categoryName);
            const response = await apiClient.get(`/procedures/category/${encodedCategory}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching procedures for category ${categoryName}:`, error);
            throw error;
        }
    },

    getProcedureById: async (id) => {
        try {
            const response = await apiClient.get(`/procedures/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching procedure details for id ${id}:`, error);
            throw error;
        }
    },

    getProcedureReports: async (procedureId) => {
        try {
            const response = await apiClient.get(`/reports/procedure/${procedureId}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching reports for procedure ${procedureId}:`, error);
            throw error;
        }
    },

    createReport: async (payload) => {
        try {
            const response = await apiClient.post('/reports/', payload);
            return response.data;
        } catch (error) {
            console.error('Error submitting report:', error);
            throw error;
        }
    },
};