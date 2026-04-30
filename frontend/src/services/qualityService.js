/**
 * Dataset Quality & Problem Detection Service
 * Endpoints: /quality/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const qualityService = {

  /**
   * Run full dataset quality check.
   * @param {string} filename - uploaded filename
   * @param {string} [targetColumn] - optional target column name
   * @returns health_score, quality_report, outliers, imbalance, time_series, nlp detection
   */
  async checkQuality(filename, targetColumn = null) {
    const params = { filename };
    if (targetColumn) params.target_column = targetColumn;
    const { data } = await axios.get(`${API_BASE}/quality/check`, { params });
    return data;
  },
};

export default qualityService;
