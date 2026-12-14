export const toErrorMessage = (error: unknown): string =>
  typeof error === 'string'
    ? error
    : Array.isArray(error) && error.length
      ? error.map(toErrorMessage).join('. ')
      : error instanceof Error
        ? error.message
        : 'Something went wrong';
