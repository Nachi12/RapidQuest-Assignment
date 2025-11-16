import { OpenAI } from 'openai';
import config from '../config.js';
import { logger } from '../utils/logger.js';

let openaiClient = null;

if (config.openaiApiKey) {
  openaiClient = new OpenAI({
    apiKey: config.openaiApiKey,
  });
}

export async function analyzeSentiment(text) {
  if (!openaiClient) {
    return analyzeSentimentLocal(text);
  }

  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: `Analyze the sentiment of this text and return JSON with sentiment (positive/negative/neutral) and confidence (0-1).

Text: "${text.substring(0, 300)}"

Return only valid JSON, no markdown.`,
        },
      ],
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    const parsed = JSON.parse(content);

    return {
      sentiment: parsed.sentiment || 'neutral',
      confidence: Math.min(Math.max(parsed.confidence || 0.5, 0), 1),
    };
  } catch (err) {
    logger.warn('OpenAI sentiment analysis failed, using local:', err.message);
    return analyzeSentimentLocal(text);
  }
}

function analyzeSentimentLocal(text) {
  const lowerText = text.toLowerCase();

  // Positive indicators
  const positiveWords = [
    'excellent',
    'great',
    'good',
    'amazing',
    'wonderful',
    'fantastic',
    'love',
    'best',
    'brilliant',
    'perfect',
  ];

  // Negative indicators
  const negativeWords = [
    'bad',
    'terrible',
    'awful',
    'horrible',
    'hate',
    'worst',
    'poor',
    'disappointing',
    'failed',
    'disaster',
  ];

  let positiveCount = 0;
  let negativeCount = 0;

  for (const word of positiveWords) {
    if (lowerText.includes(word)) positiveCount++;
  }

  for (const word of negativeWords) {
    if (lowerText.includes(word)) negativeCount++;
  }

  let sentiment = 'neutral';
  let confidence = 0.5;

  if (positiveCount > negativeCount) {
    sentiment = 'positive';
    confidence = Math.min(0.9, 0.5 + positiveCount * 0.1);
  } else if (negativeCount > positiveCount) {
    sentiment = 'negative';
    confidence = Math.min(0.9, 0.5 + negativeCount * 0.1);
  }

  return { sentiment, confidence };
}
