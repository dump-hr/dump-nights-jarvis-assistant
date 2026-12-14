import { noteTitle } from './noteTitle';

const ATTACHED_DOCUMENT = /\n\n\[Attached document: ([^\]]+)\]$/;
const UPLOAD_SUFFIX = /-\d{10,}$/;

export const fileTitle = (name: string) => name.replace(/\.[^.]+$/, '');

export const splitAttachment = (text: string) => {
  const match = ATTACHED_DOCUMENT.exec(text);

  if (!match) {
    return { text };
  }

  return {
    text: text.slice(0, match.index),
    attachment: noteTitle(match[1]).replace(UPLOAD_SUFFIX, ''),
  };
};
