/**
 * Model Versioning Service (MLflow-like)
 * Endpoints: /versions/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const versionsService = {

  /** Register a new model version */
  async registerVersion(payload) {
    const { data } = await axios.post(`${API_BASE}/versions/register`, payload);
    return data;
  },

  /** List all versions, optionally filtered by model name */
  async listVersions(modelName = null) {
    const params = modelName ? { model_name: modelName } : {};
    const { data } = await axios.get(`${API_BASE}/versions/list`, { params });
    return data;
  },

  /** Compare two versions side-by-side */
  async compareVersions(v1Id, v2Id) {
    const { data } = await axios.get(`${API_BASE}/versions/compare`, {
      params: { v1_id: v1Id, v2_id: v2Id },
    });
    return data;
  },

  /** Roll back to a specific version (makes it active) */
  async rollback(versionId) {
    const { data } = await axios.post(`${API_BASE}/versions/${versionId}/rollback`);
    return data;
  },

  /** Update notes/tags for a version */
  async updateVersion(versionId, payload) {
    const { data } = await axios.patch(`${API_BASE}/versions/${versionId}`, payload);
    return data;
  },

  /** Delete a version from the registry */
  async deleteVersion(versionId, deleteFile = false) {
    const { data } = await axios.delete(`${API_BASE}/versions/${versionId}`, {
      params: { delete_file: deleteFile },
    });
    return data;
  },

  /** Get the active version for a named model */
  async getActiveVersion(modelName) {
    const { data } = await axios.get(`${API_BASE}/versions/active/${modelName}`);
    return data;
  },
};

export default versionsService;
