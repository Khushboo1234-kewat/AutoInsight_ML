/**
 * NLP (Natural Language Processing) Service
 * Endpoints: /nlp/
 */
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const nlpService = {

  /**
   * Auto-detect which columns are candidates for NLP.
   * @param {string} filename - uploaded filename
   */
  async detectTextColumns(filename) {
    const { data } = await axios.post(`${API_BASE}/nlp/detect-text-columns`, null, {
      params: { filename },
    });
    return data;
  },

  /**
   * Run sentiment analysis on an array of texts.
   * @param {string[]} texts
   * @returns { results: [{text, polarity, subjectivity, label}], summary }
   */
  async analyzeSentiment(texts) {
    const { data } = await axios.post(`${API_BASE}/nlp/sentiment`, { texts });
    return data;
  },

  /**
   * Train a text classifier on an uploaded dataset.
   * @param {Object} config - { filename, text_column, target_column, model_type, max_features, ngram_max }
   */
  async trainClassifier(config) {
    const { data } = await axios.post(`${API_BASE}/nlp/train-classifier`, config);
    return data;
  },

  /**
   * Make predictions using a trained NLP pipeline.
   * @param {string} modelName - saved model name
   * @param {string[]} texts
   */
  async predict(modelName, texts) {
    const { data } = await axios.post(`${API_BASE}/nlp/predict`, {
      model_name: modelName,
      texts,
    });
    return data;
  },

  /**
   * Extract top keywords/terms from a list of texts.
   * @param {string[]} texts
   * @param {number} topN - number of keywords to return
   */
  async extractKeywords(texts, topN = 15) {
    const { data } = await axios.post(`${API_BASE}/nlp/keywords`, { texts, top_n: topN });
    return data;
  },

  /**
   * Full NLP analysis of a single text column from an uploaded dataset.
   * @param {string} filename
   * @param {string} textColumn
   */
  async analyzeColumn(filename, textColumn) {
    const { data } = await axios.post(`${API_BASE}/nlp/analyze-column`, null, {
      params: { filename, text_column: textColumn },
    });
    return data;
  },
};

export default nlpService;
