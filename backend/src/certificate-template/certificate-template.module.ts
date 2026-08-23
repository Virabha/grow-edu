import { Module } from '@nestjs/common';
import { CertificateDesignController } from './certificate-design.controller';
import { CertificateDesignService } from './certificate-design.service';
import { CertificateTemplateController } from './certificate-template.controller';
import { CertificateTemplateService } from './certificate-template.service';

@Module({
  controllers: [CertificateTemplateController, CertificateDesignController],
  providers: [CertificateTemplateService, CertificateDesignService],
  exports: [CertificateTemplateService, CertificateDesignService],
})
export class CertificateTemplateModule {}
