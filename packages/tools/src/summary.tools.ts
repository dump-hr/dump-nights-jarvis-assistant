import type { ObsidianService } from '@jarvis/memory';
import type { Tool } from './tool';

export interface SummaryToolsDeps {
  obsidian: ObsidianService;
}

const SUMMARIES_FOLDER = 'Summaries';

const summaryPath = (notePath: string) => `${SUMMARIES_FOLDER}/${notePath}`;

export function createSummaryTools({ obsidian }: SummaryToolsDeps): Tool[] {
  return [
    {
      definition: {
        name: 'save_summary',
        description:
          'Saves a summary of a note in the Summaries folder of the vault, in the same subfolder and with the same name as the note. Call it after you write a summary of a note. This is the only way to save a summary; do not use write_note for it. Write the summary yourself and pass it as content.',
        parameters: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Path of the summarized note in the vault.',
            },
            content: {
              type: 'string',
              description: 'The summary text to save.',
            },
          },
          required: ['path', 'content'],
        },
      },
      async execute({ path, content }: { path: string; content: string }) {
        const target = summaryPath(path);
        await obsidian.writeNote(target, content);
        return { path, summaryPath: target };
      },
    },
    {
      definition: {
        name: 'get_summary',
        description:
          'Returns the previously saved summary of a note. Returns null if none exists, or null with stale=true if the note was changed after the summary was saved; then read the note, write a new summary and save it with save_summary.',
        parameters: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Path of the note in the vault.',
            },
          },
          required: ['path'],
        },
      },
      async execute({ path }: { path: string }) {
        const summary = await obsidian.findNote(summaryPath(path));
        if (summary === null) {
          return { summary: null };
        }

        const [noteModifiedAt, summaryModifiedAt] = await Promise.all([
          obsidian.getModifiedAt(path),
          obsidian.getModifiedAt(summaryPath(path)),
        ]);
        if (noteModifiedAt > summaryModifiedAt) {
          return { summary: null, stale: true };
        }
        return { summary };
      },
    },
  ];
}
