const axios = require('axios');
const env = require('../config/env');
/**
 * Custom error subclass indicating the AI service is unreachable, timed out, or returned an error status.
 */
class AiServiceError extends Error {
  constructor(message, originalError) {
    super(message);
    this.name = 'AiServiceError';
    this.isAiServiceUnavailable = true;
    this.originalError = originalError;
  }
}

/**
 * Calls the FastAPI AI moderation service to get a prediction for the submitted text.
 * 
 * @param {string} text - The content text to moderate
 * @returns {Promise<{prediction: string, confidence: number, classProbabilities: Object}>}
 * @throws {AiServiceError} if the service is unreachable or errors
 */
async function getModerationPrediction(text) {
  try {
    const url = `${env.aiServiceUrl}/predict`;
    
    console.log(`[TEMP LOG] Payload sent to FastAPI:`, JSON.stringify({ text }));
    console.log(`Calling AI Service at: ${url} (Timeout: ${env.aiServiceTimeoutMs}ms)`);
    
    const response = await axios.post(
      url,
      { text },
      {
        timeout: env.aiServiceTimeoutMs,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`[TEMP LOG] Raw FastAPI response:`, JSON.stringify(response.data));
    const { prediction, confidence, class_probabilities } = response.data;

    return {
      prediction,
      confidence,
      classProbabilities: class_probabilities,
    };
  } catch (error) {
    let message = 'AI moderation service error.';
    if (error.code === 'ECONNABORTED') {
      message = `AI moderation service request timed out after ${env.aiServiceTimeoutMs}ms.`;
    } else if (error.response) {
      message = `AI moderation service returned error code ${error.response.status}: ${JSON.stringify(error.response.data)}`;
    } else if (error.request) {
      message = 'AI moderation service is unreachable. No response was received.';
    } else {
      message = error.message;
    }
    
    console.error(`aiServiceClient Error: ${message}`);
    throw new AiServiceError(message, error);
  }
}

module.exports = {
  getModerationPrediction,
  AiServiceError,
};
