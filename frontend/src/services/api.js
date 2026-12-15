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
};