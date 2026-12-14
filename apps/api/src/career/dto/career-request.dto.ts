import {
  CV_TYPES,
  JOB_NOTE_PATH_PATTERN,
  MAX_JOB_POSTING_LENGTH,
  type AnalyzeJobRequestDto,
  type CvType,
  type ListCvsQueryDto,
  type TailorCvRequestDto,
} from '@jarvis/dto';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { trimToUndefined } from '../../common/transforms';

export class ListCvsQuery implements ListCvsQueryDto {
  @IsOptional()
  @IsIn(CV_TYPES)
  type?: CvType;
}

export class AnalyzeJobRequestBody implements AnalyzeJobRequestDto {
  @IsOptional()
  @IsUUID()
  cvId?: string;

  @Transform(trimToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(MAX_JOB_POSTING_LENGTH, {
    message: 'The job posting is too long',
  })
  text?: string;

  @Transform(trimToUndefined)
  @IsOptional()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'The link must be a full http or https address' },
  )
  url?: string;
}

export class TailorCvRequestBody implements TailorCvRequestDto {
  @IsOptional()
  @IsUUID()
  cvId?: string;

  @IsString()
  @Matches(JOB_NOTE_PATH_PATTERN, {
    message: 'jobPath must be a job posting note, e.g. Jobs/Frontend.md',
  })
  jobPath: string;
}
