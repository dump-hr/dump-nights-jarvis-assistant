import type { VectorStoreService } from '@jarvis/database';
import type { EmbeddingsService, ObsidianService } from '@jarvis/memory';
import type { Tool } from './tool';

export interface NotesToolsDeps {
  obsidian: ObsidianService;
  embeddings: EmbeddingsService;
  vectorStore: VectorStoreService;
}

const DEFAULT_SEARCH_LIMIT = 5;

export function createNotesTools({
  obsidian,
  embeddings,
  vectorStore,
}: NotesToolsDeps): Tool[] {
  const searchNotes: Tool = {
    definition: {
      name: 'search_notes',
      description:
        'Search notes by meaning. Returns the paths of the most similar notes, best match first. Use read_note to get their text.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What to look for' },
          limit: {
            type: 'number',
            description: `Maximum number of notes to return (default ${DEFAULT_SEARCH_LIMIT})`,
          },
        },
        required: ['query'],
      },
    },
    async execute({ query, limit }: { query: string; limit?: number }) {
      const vector = await embeddings.embed(query);
      const notes = await vectorStore.searchSimilar(
        vector,
        limit ?? DEFAULT_SEARCH_LIMIT,
      );
      return notes.map(({ obsidianPath, distance }) => ({
        path: obsidianPath,
        distance,
      }));
    },
  };

  const readNote: Tool = {
    definition: {
      name: 'read_note',
      description: 'Read the full text of a note from the Obsidian vault.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'Path of the note in the vault, e.g. Documents/notes.md',
          },
        },
        required: ['path'],
      },
    },
    execute: ({ path }: { path: string }) => obsidian.readNote(path),
  };

  const writeNote: Tool = {
    definition: {
      name: 'write_note',
      description:
        'Create a note, or overwrite it if it already exists, and make it searchable with search_notes. Use only when the user explicitly asks to create or edit a note file. Never use it to save a summary; summaries are saved with save_summary.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description:
              'Path of the note in the vault. Unless the user names a folder, use the Documents folder, e.g. Documents/idea.md',
          },
          content: { type: 'string', description: 'Markdown content of the note' },
        },
        required: ['path', 'content'],
      },
    },
    async execute({ path, content }: { path: string; content: string }) {
      await obsidian.writeNote(path, content);
      const vector = await embeddings.embed(content);
      const documentId = await vectorStore.save(path, vector);
      return { path, documentId };
    },
  };

  return [searchNotes, readNote, writeNote];
}
