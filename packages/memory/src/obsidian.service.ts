export interface ObsidianConfig {
  url: string;
  apiKey: string;
}

interface NoteJson {
  content?: string;
  stat?: { mtime?: number };
}

interface DirectoryJson {
  files?: unknown;
}

export interface NoteWithStat {
  content: string;
  modifiedAt: Date;
}

export class ObsidianNotConfiguredError extends Error {
  constructor() {
    super('Obsidian is not configured. Set OBSIDIAN_URL and OBSIDIAN_API_KEY.');
    this.name = 'ObsidianNotConfiguredError';
  }
}

export class ObsidianUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Obsidian API request failed', options);
    this.name = 'ObsidianUnavailableError';
  }
}

export class NoteNotFoundError extends Error {
  constructor(readonly path: string) {
    super(`Note "${path}" not found in the Obsidian vault`);
    this.name = 'NoteNotFoundError';
  }
}

export class ObsidianService {
  private readonly config?: ObsidianConfig;

  constructor(config?: ObsidianConfig) {
    if (!config) {
      return;
    }

    if (!config.apiKey) {
      throw new Error('Obsidian apiKey is not set');
    }

    let url: URL;
    try {
      url = new URL(config.url);
    } catch {
      throw new Error(`Obsidian url is not valid: "${config.url}"`);
    }

    this.config = { url: url.origin, apiKey: config.apiKey };
  }

  get isConfigured(): boolean {
    return this.config !== undefined;
  }

  private noteUrl(baseUrl: string, path: string): string {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    return `${baseUrl}/vault/${encoded}`;
  }

  private async request(
    path: string,
    options?: RequestInit,
  ): Promise<Response> {
    if (!this.config) {
      throw new ObsidianNotConfiguredError();
    }

    let res: Response;

    try {
      const headers = new Headers(options?.headers);

      headers.set('Authorization', `Bearer ${this.config.apiKey}`);
      if (!headers.has('Accept')) {
        headers.set('Accept', 'text/markdown');
      }

      res = await fetch(this.noteUrl(this.config.url, path), {
        ...options,
        headers,
      });
    } catch (error) {
      throw new ObsidianUnavailableError({ cause: error });
    }

    if (res.status === 404) {
      throw new NoteNotFoundError(path);
    }

    if (!res.ok) {
      throw new Error(`Obsidian API error (${res.status}) for "${path}"`);
    }

    return res;
  }

  async readNote(path: string): Promise<string> {
    const res = await this.request(path);
    return res.text();
  }

  async getModifiedAt(path: string): Promise<Date> {
    return (await this.readNoteWithStat(path)).modifiedAt;
  }

  async listNotes(): Promise<string[]> {
    const notes: string[] = [];
    const folders = [''];

    for (let folder = folders.pop(); folder !== undefined; folder = folders.pop()) {
      for (const entry of await this.listFolder(folder)) {
        const path = entry.startsWith(folder) ? entry : folder + entry;
        const name = path.replace(/\/$/, '').split('/').pop() ?? '';

        if (name.startsWith('.')) continue;
        if (path.endsWith('/')) folders.push(path);
        else if (path.toLowerCase().endsWith('.md')) notes.push(path);
      }
    }

    return notes.sort();
  }

  private async listFolder(folder: string): Promise<string[]> {
    const res = await this.request(folder, {
      headers: { Accept: 'application/json' },
    });

    let body: DirectoryJson;
    try {
      body = (await res.json()) as DirectoryJson;
    } catch (error) {
      throw new Error(`Obsidian returned invalid JSON for folder "${folder}"`, {
        cause: error,
      });
    }

    if (!Array.isArray(body.files)) {
      throw new TypeError(`Obsidian listing of "${folder}" has no files`);
    }
    return body.files.filter((file): file is string => typeof file === 'string');
  }

  async readNoteWithStat(path: string): Promise<NoteWithStat> {
    const res = await this.request(path, {
      headers: { Accept: 'application/vnd.olrapi.note+json' },
    });

    let note: NoteJson;
    try {
      note = (await res.json()) as NoteJson;
    } catch (error) {
      throw new Error(`Obsidian returned invalid JSON for "${path}"`, {
        cause: error,
      });
    }

    const mtime = note.stat?.mtime;
    if (typeof mtime !== 'number') {
      throw new TypeError(`Obsidian response for "${path}" has no stat.mtime`);
    }

    return { content: note.content ?? '', modifiedAt: new Date(mtime) };
  }

  async findNote(path: string): Promise<string | null> {
    try {
      return await this.readNote(path);
    } catch (error) {
      if (error instanceof NoteNotFoundError) {
        return null;
      }
      throw error;
    }
  }

  async writeNote(path: string, content: string): Promise<void> {
    await this.request(path, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/markdown' },
      body: content,
    });
  }
}
