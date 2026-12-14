import {
  MAX_FILE_SIZE,
  UploadDocumentResponseDto,
  VaultSyncStatusDto,
} from '@jarvis/dto';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { UploadedDocumentDto } from './dto/uploaded-document.dto';
import { VaultIndexService } from './vault-index.service';

@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documents: DocumentsService,
    private readonly vaultIndex: VaultIndexService,
  ) {}

  @Post('sync')
  @HttpCode(HttpStatus.ACCEPTED)
  startSync(): VaultSyncStatusDto {
    return this.vaultIndex.start();
  }

  @Get('sync')
  syncStatus(): VaultSyncStatusDto {
    return this.vaultIndex.status();
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_FILE_SIZE })],
      }),
    )
    file: UploadedDocumentDto,
  ): Promise<UploadDocumentResponseDto> {
    return this.documents.upload(file);
  }
}
