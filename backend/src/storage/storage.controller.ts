import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Body,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { StorageService } from "./storage.service";
import { GetUploadKeyDto } from "./dto/get-upload-key.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Authenticated } from '../auth/decorators/authenticated.decorator';
import {
  assertPdfUpload,
  assertImageUpload,
  assertAttachmentUpload,
  assertNoExecutableContent,
  assertKeyExtensionAllowed,
} from "./upload-validation";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

const DOCUMENT_KEY_PREFIX = "documents/";
const ATTACHMENT_KEY_PREFIX = "attachments/";
const IMAGE_KEY_PREFIX = "images/";

@ApiTags("storage")
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Authenticated()
  @ApiOperation({ summary: "Get upload key for storage" })
  @ApiResponse({ status: 200, description: "Upload key generated" })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post("upload-key")
  getUploadKey(
    @Body() body: GetUploadKeyDto,
    @CurrentUser() user: { userId: string },
  ) {
    if (body.fileName) {
      assertKeyExtensionAllowed(body.fileName, body.type);
    }

    if (!body.fileName?.trim()) {
      throw new BadRequestException("File name is required");
    }
    const extension = assertAllowedUploadName(body.type, body.fileName);
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);

    let key: string;
    if (body.contentType?.startsWith("video/") || body.type === "lesson") {
      const bId = body.batchId || "uncategorized";
      const lId = body.lessonId || "general";
      key = `videos/${user.userId}/${bId}/${lId}/${timestamp}-${random}.${extension}`;
    } else if (body.batchId && body.type === "batch") {
      key = `images/batch/${user.userId}/${body.batchId}/${timestamp}-${random}.${extension}`;
    } else if (body.type === "payment-proofs") {
      key = `payment-proofs/${user.userId}/${timestamp}-${random}.${extension}`;
    } else if (body.type === "documents") {
      key = `documents/${user.userId}/${timestamp}-${random}.${extension}`;
    } else if (body.type === "attachments") {
      key = `attachments/${user.userId}/${timestamp}-${random}.${extension}`;
    } else {
      key = `images/${body.type}/${user.userId}/${timestamp}-${random}.${extension}`;
    }

    return {
      key,
      uploadEndpoint: "/storage/upload",
    };
  }

  @Authenticated()
  @Post("upload")
  // Multer buffers the whole file in memory and defaults to no size limit, so a
  // single large upload could exhaust the process. Cap it; long-form video
  // belongs in the Bunny Stream pipeline, not here.
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Upload file to Bunny Storage" })
  @ApiResponse({ status: 200, description: "File uploaded" })
  async uploadFile(
    @UploadedFile() file: MulterFile,
    @Body() body: { key?: string },
    @CurrentUser() user: { userId: string },
  ) {
    if (!file) {
      throw new BadRequestException("No file provided");
    }

    const key = body.key;
    if (!key) {
      throw new BadRequestException("Upload key is required");
    }

    const keyParts = key.split("/");
    const containsUserId = keyParts.some((part) => part === user.userId);
    if (!containsUserId)
      throw new BadRequestException("Upload key does not belong to this user");

    assertNoExecutableContent(file.buffer);

    if (key.startsWith(DOCUMENT_KEY_PREFIX) || key.toLowerCase().endsWith(".pdf") || file.buffer) {
      assertUploadedBytes(key, file.mimetype, file.originalname, file.buffer);
    } else if (key.startsWith(ATTACHMENT_KEY_PREFIX)) {
      assertAttachmentUpload(file.mimetype, file.originalname, file.buffer);
    } else if (key.startsWith(IMAGE_KEY_PREFIX)) {
      assertImageUpload(file.mimetype, file.originalname);
    }

    await this.storageService.uploadFile(file.buffer, key, file.mimetype);

    return { url: this.storageService.getCdnUrl(key), key };
  }
}
