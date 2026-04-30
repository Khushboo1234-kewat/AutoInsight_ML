/**
 * Hyperparameter Optimization Service
 * Endpoints: /optimize/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const optimizationService = {

  /**
   * Run hyperparameter optimization for a model.
   * @param {Object} config - { filename, target_column, model_type, method, n_trials, cv_folds }
   * @returns optimization results with best_params, cv_best_score, test_metrics, trials
   */
  async autoOptimize(config) {
    const { data } = await axios.post(`${API_BASE}/optimize/`, config);
    return data;
  },

  /**
   * Get list of optimizable models and supported methods.
   */
  async getSupportedModels() {
    const { data } = await axios.get(`${API_BASE}/optimize/supported-models`);
    return data;
  },
};

export default optimizationService;
