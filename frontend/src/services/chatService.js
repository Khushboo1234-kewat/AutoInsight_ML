import api from './api';

const chatService = {
    query: async (message, context = {}) => {
        const response = await api.post('/chat/query', { message, context });
        return response.data;
    }
};

export default chatService;
