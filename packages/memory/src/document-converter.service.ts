import path from 'node:path';
import OfficeParser from 'officeparser';
import { createWorker } from 'tesseract.js';

export interface DocumentInput {
  buffer: Buffer;
  filename: string;
  mimeType?: string;
}

export interface ConvertedDocument {
  markdown: string;
}

const OCR_LANGUAGES = 'hrv+eng';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp']);

export class DocumentConverterService {
  async convert(input: DocumentInput): Promise<ConvertedDocument> {
    try {
      const extension = path.extname(input.filename).toLowerCase();

      let markdown: string;

      if (IMAGE_EXTENSIONS.has(extension)) {
        markdown = await this.convertImage(input.buffer);
      } else if (extension === '.txt' || extension === '.md') {
        markdown = input.buffer.toString('utf-8');
      } else {
        markdown = await this.convertDocument(input.buffer);
      }

      if (!markdown.trim()) {
        throw new Error('No text was extracted');
      }

      return { markdown };
    } catch (error) {
      throw new Error('Failed to convert document', { cause: error });
    }
  }

  private async convertImage(buffer: Buffer): Promise<string> {
    const worker = await createWorker(OCR_LANGUAGES);

    try {
      const { data } = await worker.recognize(buffer);
      return data.text;
    } finally {
      await worker.terminate();
    }
  }

  private async convertDocument(buffer: Buffer): Promise<string> {
    const ast = await OfficeParser.parseOffice(buffer, {
      ocr: true,
      extractAttachments: true,
      ocrConfig: {
        language: OCR_LANGUAGES,
        preserveLayout: true,
      },
    });
    const result = await ast.to('md');
    return result.value;
  }
}
