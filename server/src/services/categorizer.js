import { OpenAI } from 'openai';
import config from '../config.js';
import { logger } from '../utils/logger.js';

let openaiClient = null;

if (config.openaiApiKey) {
  openaiClient = new OpenAI({
    apiKey: config.openaiApiKey,
  });
}

export async function categorizeDocument(text) {
  if (!openaiClient) {
    return categorizeLocal(text);
  }

  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: `Analyze this document and return a JSON object with topic, team, and docType fields. Keep responses short.

Document excerpt: ${text.substring(0, 500)}

Return valid JSON only, no markdown or explanation.`,
        },
      ],
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    const parsed = JSON.parse(content);

    return {
      topic: parsed.topic || 'General',
      team: parsed.team || 'General',
      docType: parsed.docType || 'Other',
    };
  } catch (err) {
    logger.warn('OpenAI categorization failed, using local:', err.message);
    return categorizeLocal(text);
  }
}

function categorizeLocal(text) {
  const lowerText = text.toLowerCase();

  // Simple keyword-based categorization
  let topic = 'General';
  let team = 'General';
  let docType = 'Other';

  if (lowerText.includes('marketing') || lowerText.includes('campaign')) {
    topic = 'Marketing';
    team = 'Marketing';
  }
  if (lowerText.includes('sales') || lowerText.includes('revenue')) {
    topic = 'Sales';
    team = 'Sales';
  }
  if (lowerText.includes('product') || lowerText.includes('feature')) {
    topic = 'Product';
    team = 'Product';
  }
  if (lowerText.includes('brand') || lowerText.includes('identity')) {
    topic = 'Branding';
    team = 'Marketing';
  }

  if (lowerText.includes('strategy')) docType = 'Strategy';
  if (lowerText.includes('report')) docType = 'Report';
  if (lowerText.includes('guide') || lowerText.includes('manual')) docType = 'Guide';
  if (lowerText.includes('proposal')) docType = 'Proposal';

  return { topic, team, docType };
}
