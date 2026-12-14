import { VectorStoreService } from '@jarvis/database';
import { UploadDocumentResponseDto } from '@jarvis/dto';
import {
  DocumentConverterService,
  EmbeddingsService,
  ObsidianService,
} from '@jarvis/memory';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import path from 'node:path';
import {
  decodeFilename,
  UploadedDocumentDto,
} from './dto/uploaded-document.dto';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly converter: DocumentConverterService,
    private readonly obsidian: ObsidianService,
    private readonly embeddings: EmbeddingsService,
    private readonly vectorStore: VectorStoreService,
  ) {}

  async upload(file: UploadedDocumentDto): Promise<UploadDocumentResponseDto> {
    if (!this.obsidian.isConfigured) {
      throw new ServiceUnavailableException(
        'Document upload is disabled because Obsidian is not configured.',
      );
    }

    const filename = decodeFilename(file);
    const { markdown } = await this.converter.convert({
      buffer: file.buffer,
      filename,
      mimeType: file.mimetype,
    });

    const name = path.parse(filename).name;
    const obsidianPath = `Documents/${name}-${Date.now()}.md`;

    await this.obsidian.writeNote(obsidianPath, markdown);
    const vector = await this.embeddings.embed(markdown);
    const documentId = await this.vectorStore.save(obsidianPath, vector);

    return { documentId, path: obsidianPath };
  }
}
