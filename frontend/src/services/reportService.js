/**
 * Report Generation Service
 * Endpoints: /report/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const reportService = {

  /**
   * Generate and download a PDF report for a dataset + optional model run.
   * Triggers browser file download.
   * @param {string} filename - uploaded filename
   * @param {number} [modelRunId] - optional specific history entry ID
   */
  async downloadReport(filename, modelRunId = null) {
    const params = { filename };
    if (modelRunId !== null) params.model_run_id = modelRunId;

    const response = await axios.get(`${API_BASE}/report/generate`, {
      params,
      responseType: 'blob',
    });

    // Trigger browser download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    let fileName = `autoinsight_report_${filename}.pdf`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="(.+)"/);
      if (match) fileName = match[1];
    }
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return { success: true, filename: fileName };
  },

  /**
   * Get list of previously generated PDF reports.
   */
  async listReports() {
    const { data } = await axios.get(`${API_BASE}/report/list`);
    return data;
  },
};

export default reportService;
