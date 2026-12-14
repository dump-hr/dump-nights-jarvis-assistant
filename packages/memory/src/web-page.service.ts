import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

export interface WebPage {
  url: string;
  title: string;
  text: string;
}

export class WebPageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'WebPageError';
  }
}

const TIMEOUT_MS = 15000;
const MAX_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const MIN_TEXT_LENGTH = 50;

const privateRanges = new BlockList();
privateRanges.addSubnet('0.0.0.0', 8, 'ipv4');
privateRanges.addSubnet('10.0.0.0', 8, 'ipv4');
privateRanges.addSubnet('100.64.0.0', 10, 'ipv4');
privateRanges.addSubnet('127.0.0.0', 8, 'ipv4');
privateRanges.addSubnet('169.254.0.0', 16, 'ipv4');
privateRanges.addSubnet('172.16.0.0', 12, 'ipv4');
privateRanges.addSubnet('192.168.0.0', 16, 'ipv4');
privateRanges.addAddress('::', 'ipv6');
privateRanges.addAddress('::1', 'ipv6');
privateRanges.addSubnet('fc00::', 7, 'ipv6');
privateRanges.addSubnet('fe80::', 10, 'ipv6');

export class WebPageService {
  async fetch(rawUrl: string): Promise<WebPage> {
    let url = this.parseUrl(rawUrl);
    let response: Response | undefined;

    for (let redirects = 0; ; redirects++) {
      await this.assertPublicHost(url);

      try {
        response = await fetch(url, {
          redirect: 'manual',
          signal: AbortSignal.timeout(TIMEOUT_MS),
          headers: {
            Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
            'User-Agent': 'Mozilla/5.0 (compatible; JarvisBot/1.0)',
          },
        });
      } catch (error) {
        throw new WebPageError(`Could not open ${url.host}`, { cause: error });
      }

      const location = response.headers.get('location');
      if (response.status < 300 || response.status >= 400 || !location) {
        break;
      }
      if (redirects >= MAX_REDIRECTS) {
        throw new WebPageError('The page redirects too many times');
      }
      url = this.parseUrl(new URL(location, url).toString());
    }

    if (!response.ok) {
      throw new WebPageError(
        `The page returned an error (${response.status}). Paste the text of the posting instead.`,
      );
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!/text\/html|application\/xhtml|text\/plain/.test(contentType)) {
      throw new WebPageError('The link does not point to a web page');
    }

    const body = await this.readLimited(response);
    const page = contentType.includes('text/plain')
      ? { title: '', text: body.trim() }
      : extractPage(body);

    if (page.text.length < MIN_TEXT_LENGTH) {
      throw new WebPageError(
        'No job posting text was found on the page. It may need a login or JavaScript; paste the text instead.',
      );
    }

    return { url: url.toString(), ...page };
  }

  private parseUrl(raw: string): URL {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new WebPageError('The link is not a valid URL');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new WebPageError('Only http and https links are supported');
    }
    return url;
  }

  private async assertPublicHost(url: URL): Promise<void> {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    let addresses: { address: string; family: number }[];

    if (isIP(host)) {
      addresses = [{ address: host, family: isIP(host) }];
    } else {
      try {
        addresses = await lookup(host, { all: true });
      } catch (error) {
        throw new WebPageError(`Could not find ${host}`, { cause: error });
      }
    }

    const blocked = addresses.some(({ address, family }) =>
      privateRanges.check(address, family === 6 ? 'ipv6' : 'ipv4'),
    );
    if (blocked) {
      throw new WebPageError('Only public web pages can be opened');
    }
  }

  private async readLimited(response: Response): Promise<string> {
    const reader = response.body?.getReader();
    if (!reader) {
      return '';
    }

    const decoder = new TextDecoder();
    let size = 0;
    let text = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new WebPageError('The page is too large');
      }
      text += decoder.decode(value, { stream: true });
    }

    return text + decoder.decode();
  }
}

interface JsonLdJobPosting {
  '@type'?: string | string[];
  title?: string;
  description?: string;
  hiringOrganization?: { name?: string };
  '@graph'?: JsonLdJobPosting[];
}

function extractPage(html: string): { title: string; text: string } {
  const posting = findJsonLdPosting(html);
  if (posting?.description) {
    const company = posting.hiringOrganization?.name;
    const title = [posting.title, company].filter(Boolean).join(' - ');
    return { title, text: htmlToText(posting.description) };
  }

  const title = decodeEntities(
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '',
  ).trim();
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;

  return {
    title,
    text: htmlToText(
      body.replace(/<(nav|footer|form|iframe)\b[\s\S]*?<\/\1>/gi, ' '),
    ),
  };
}

function findJsonLdPosting(html: string): JsonLdJobPosting | undefined {
  const scripts = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );

  for (const [, json] of scripts) {
    try {
      const data = JSON.parse(json) as JsonLdJobPosting | JsonLdJobPosting[];
      const items = (Array.isArray(data) ? data : [data]).flatMap((item) => [
        item,
        ...(item['@graph'] ?? []),
      ]);
      const posting = items.find((item) =>
        [item['@type']].flat().includes('JobPosting'),
      );
      if (posting) return posting;
    } catch {
    }
  }
  return undefined;
}

function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(
        /<\/?(p|div|section|article|main|header|h[1-6]|ul|ol|li|tr|table)\b[^>]*>/gi,
        '\n',
      )
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\f\v ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/^-$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] === '#') {
      const point =
        code[1].toLowerCase() === 'x'
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
      return Number.isNaN(point) || point > 0x10ffff
        ? entity
        : String.fromCodePoint(point);
    }
    return named[code.toLowerCase()] ?? entity;
  });
}
