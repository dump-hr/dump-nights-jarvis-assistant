export const noteTitle = (path: string | null) =>
  path ? (path.split('/').pop() ?? path).replace(/\.md$/i, '') : 'Removed note';
