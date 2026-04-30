import { API_ENDPOINTS } from '../utils/constants';
import api from './api';

const dataService = {
    uploadDataset: (formData) =>
        api.post(API_ENDPOINTS.DATA.UPLOAD, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
    getPreview: (datasetId) => api.post(`${API_ENDPOINTS.DATA.PREVIEW}?filename=${encodeURIComponent(datasetId)}`),
    processData: (config) => api.post(API_ENDPOINTS.DATA.PROCESS, config),
    listDatasets: () => api.get(API_ENDPOINTS.DATA.LIST),
    deleteDataset: (datasetId) => api.delete(`${API_ENDPOINTS.DATA.LIST}?filename=${datasetId}`),
    getDatasetInfo: (datasetId) => api.get(`${API_ENDPOINTS.DATA.LIST}?filename=${datasetId}`),
};

export default dataService;
