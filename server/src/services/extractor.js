import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';

export async function extractTextFromPDF(filePath) {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text || '';
  } catch (err) {
    logger.error('PDF extraction error:', err);
    throw new Error(`Failed to extract PDF: ${err.message}`);
  }
}

export async function extractTextFromDocx(filePath) {
  try {
    const arrayBuffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value || '';
  } catch (err) {
    logger.error('DOCX extraction error:', err);
    throw new Error(`Failed to extract DOCX: ${err.message}`);
  }
}

export async function extractTextFromPPTX(filePath) {
  try {
    // For PPTX, we need to extract XML from the ZIP file
    const { default: AdmZip } = await import('adm-zip');
    const zip = new AdmZip(filePath);
    const entries = zip.getEntries();
    
    let text = '';
    for (const entry of entries) {
      if (entry.entryName.includes('slide') && entry.entryName.endsWith('.xml')) {
        const content = entry.getData().toString('utf8');
        // Extract text from XML tags
        const matches = content.match(/<a:t>([^<]+)<\/a:t>/g);
        if (matches) {
          text += matches.map((m) => m.replace(/<[^>]+>/g, '')).join(' ') + ' ';
        }
      }
    }
    return text || '';
  } catch (err) {
    logger.error('PPTX extraction error:', err);
    throw new Error(`Failed to extract PPTX: ${err.message}`);
  }
}

export async function extractTextFromImage(filePath) {
  try {
    const worker = await createWorker();
    const result = await worker.recognize(filePath);
    await worker.terminate();
    return result.data.text || '';
  } catch (err) {
    logger.error('OCR extraction error:', err);
    throw new Error(`Failed to extract image: ${err.message}`);
  }
}

export async function extractTextFromFile(filePath, fileType) {
  switch (fileType) {
    case 'pdf':
      return extractTextFromPDF(filePath);
    case 'docx':
      return extractTextFromDocx(filePath);
    case 'pptx':
      return extractTextFromPPTX(filePath);
    case 'image':
      return extractTextFromImage(filePath);
    case 'text':
      return fs.readFileSync(filePath, 'utf8');
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}
