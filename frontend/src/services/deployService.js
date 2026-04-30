/**
 * One-Click Model Deployment Service
 * Endpoints: /deploy/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const deployService = {

  /**
   * Deploy a trained model — generates server.py, Dockerfile, manifest.
   * @param {Object} config - { model_path, model_name, task_type,
   *   feature_columns, target_column, description }
   * @returns { status, deploy_id, manifest, next_steps }
   */
  async deployModel(config) {
    const { data } = await axios.post(`${API_BASE}/deploy/`, config);
    return data;
  },

  /**
   * List all deployments.
   */
  async listDeployments() {
    const { data } = await axios.get(`${API_BASE}/deploy/list`);
    return data;
  },

  /**
   * Get deployment manifest by deploy ID.
   * @param {string} deployId
   */
  async getManifest(deployId) {
    const { data } = await axios.get(`${API_BASE}/deploy/${deployId}/manifest`);
    return data;
  },

  /**
   * Get the generated Dockerfile content.
   * @param {string} deployId
   */
  async getDockerfile(deployId) {
    const { data } = await axios.get(`${API_BASE}/deploy/${deployId}/dockerfile`);
    return data;
  },

  /**
   * Get the generated FastAPI server.py content.
   * @param {string} deployId
   */
  async getServerCode(deployId) {
    const { data } = await axios.get(`${API_BASE}/deploy/${deployId}/server-code`);
    return data;
  },

  /**
   * Remove a deployment from the registry.
   * @param {string} deployId
   */
  async removeDeployment(deployId) {
    const { data } = await axios.delete(`${API_BASE}/deploy/${deployId}`);
    return data;
  },
};

export default deployService;
