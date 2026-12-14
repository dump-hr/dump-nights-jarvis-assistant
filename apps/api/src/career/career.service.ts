import { CareerError, CareerService as CoreCareerService } from '@jarvis/ai';
import {
  AnalyzeJobRequestDto,
  CvDetailDto,
  CvDto,
  CvMatchDto,
  CvType,
  TailorCvRequestDto,
} from '@jarvis/dto';
import { ObsidianService, WebPageError } from '@jarvis/memory';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  decodeFilename,
  UploadedDocumentDto,
} from '../documents/dto/uploaded-document.dto';

@Injectable()
export class CareerService {
  constructor(
    private readonly career: CoreCareerService,
    private readonly obsidian: ObsidianService,
  ) {}

  listCvs(type?: CvType): Promise<CvDto[]> {
    return this.career.listCvs(type);
  }

  getCv(id: string): Promise<CvDetailDto> {
    return this.withVault(() => this.career.getCv(id));
  }

  importCv(file: UploadedDocumentDto): Promise<CvDto> {
    return this.withVault(() =>
      this.career.importCv({
        buffer: file.buffer,
        filename: decodeFilename(file),
        mimeType: file.mimetype,
      }),
    );
  }

  analyzeJob(body: AnalyzeJobRequestDto): Promise<CvMatchDto> {
    return this.withVault(() => this.career.analyzeJob(body));
  }

  tailorCv(body: TailorCvRequestDto): Promise<CvDetailDto> {
    return this.withVault(() => this.career.tailorCv(body));
  }

  private async withVault<T>(action: () => Promise<T>): Promise<T> {
    if (!this.obsidian.isConfigured) {
      throw new ServiceUnavailableException(
        'The career assistant is disabled because Obsidian is not configured.',
      );
    }

    try {
      return await action();
    } catch (error) {
      if (error instanceof CareerError) {
        throw error.kind === 'not_found'
          ? new NotFoundException(error.message)
          : new BadRequestException(error.message);
      }
      if (error instanceof WebPageError) {
        throw new UnprocessableEntityException(error.message);
      }
      throw error;
    }
  }
}
