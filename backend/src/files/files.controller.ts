import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { FilesService } from "./files.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiConsumes,
} from "@nestjs/swagger";
import { Authenticated } from '../auth/decorators/authenticated.decorator';
import { resolveFilesUpload } from "../storage/upload-validation";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

@ApiTags("files")
@Controller('files')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Authenticated()
  @Post("storage/upload-url")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  @ApiOperation({ summary: "Upload a file to storage" })
  @ApiConsumes("multipart/form-data")
  async uploadFile(
    @UploadedFile() file: { buffer: Buffer; mimetype: string; originalname: string } | undefined,
    @Body() body: { contentType?: string; folder?: string },
  ) {
    if (!file) {
      throw new BadRequestException(
        "File upload required. Send a multipart form with a 'file' field.",
      );
    }
    const target = resolveFilesUpload(
      body.folder,
      file.mimetype,
      file.originalname,
      file.buffer,
    );
    return this.filesService.uploadFile(
      file.buffer,
      target.contentType,
      target.folder,
      target.extension,
    );
  }

  @Authenticated()
  @Get("storage/download-url")
  @ApiOperation({ summary: "Get CDN URL for a file" })
  @ApiQuery({ name: "key", type: "string", required: true, description: "Storage key of the file" })
  getDownloadUrl(@Query("key") key?: string) {
    if (typeof key !== "string" || key.trim() === "") {
      throw new BadRequestException("key is required");
    }
    const url = this.filesService.getDownloadUrl(key);
    return { url };
  }

  @Authenticated()
  @Get("storage/resolve")
  @ApiOperation({
    summary: "Resolve a storage key to a CDN URL, reporting keys with no file behind them",
  })
  @ApiQuery({ name: "key", type: "string", required: true, description: "Storage key of the file" })
  async resolveFile(@Query("key") key?: string) {
    if (typeof key !== "string" || key.trim() === "") {
      throw new BadRequestException("key is required");
    }
    return this.filesService.getUrlWithAvailability(key.trim());
  }
}
