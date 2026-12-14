import { CvDetailDto, CvDto, CvMatchDto, MAX_FILE_SIZE } from '@jarvis/dto';
import {
  Body,
  Controller,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResponseMessage } from '../common/decorators';
import { UploadedDocumentDto } from '../documents/dto/uploaded-document.dto';
import { CareerService } from './career.service';
import {
  AnalyzeJobRequestBody,
  ListCvsQuery,
  TailorCvRequestBody,
} from './dto/career-request.dto';

@Controller('career')
export class CareerController {
  constructor(private readonly career: CareerService) {}

  @Get('cvs')
  listCvs(@Query() { type }: ListCvsQuery): Promise<CvDto[]> {
    return this.career.listCvs(type);
  }

  @Get('cvs/:id')
  getCv(@Param('id', ParseUUIDPipe) id: string): Promise<CvDetailDto> {
    return this.career.getCv(id);
  }

  @Post('cvs')
  @ResponseMessage('CV imported')
  @UseInterceptors(FileInterceptor('file'))
  importCv(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE })],
      }),
    )
    file: UploadedDocumentDto,
  ): Promise<CvDto> {
    return this.career.importCv(file);
  }

  @Post('analyze')
  analyze(@Body() body: AnalyzeJobRequestBody): Promise<CvMatchDto> {
    return this.career.analyzeJob(body);
  }

  @Post('tailor')
  @ResponseMessage('Tailored CV saved')
  tailor(@Body() body: TailorCvRequestBody): Promise<CvDetailDto> {
    return this.career.tailorCv(body);
  }
}
