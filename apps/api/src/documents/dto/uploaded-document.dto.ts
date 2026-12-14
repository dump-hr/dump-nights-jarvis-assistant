export interface UploadedDocumentDto {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
}

export const decodeFilename = ({
  originalname,
}: UploadedDocumentDto): string =>
  Buffer.from(originalname, 'latin1').toString('utf8');
