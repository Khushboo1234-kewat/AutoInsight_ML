/**
 * Auto Feature Engineering Service
 * Endpoints: /features/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const featuresService = {

  /**
   * Auto-engineer features from an uploaded dataset.
   * @param {Object} config - { filename, target_column, enable_polynomial,
   *   polynomial_degree, poly_top_n, enable_date_decompose, enable_log_transform,
   *   enable_binning, bins, enable_interactions, interaction_top_n,
   *   enable_tfidf, tfidf_max_features }
   * @returns { original_shape, new_shape, total_new_features, new_feature_breakdown,
   *            enriched_filename, preview }
   */
  async engineerFeatures(config) {
    const { data } = await axios.post(`${API_BASE}/features/engineer`, config);
    return data;
  },

  /**
   * Preview an engineered dataset by its enriched filename.
   * @param {string} filename - e.g. "engineered/myfile_engineered.csv"
   */
  async previewEngineered(filename) {
    const { data } = await axios.get(`${API_BASE}/features/preview`, {
      params: { filename },
    });
    return data;
  },
};

export default featuresService;
