import { Module } from "@nestjs/common";
import { EmailService } from "./email.service";
import { AppConfigModule } from "../config/config.module";
import { ZeptoMailEmailProvider } from "./providers/zeptomail-email.provider";

@Module({
  imports: [AppConfigModule],
  providers: [
    ZeptoMailEmailProvider,
    {
      provide: "EMAIL_PROVIDER",
      useExisting: ZeptoMailEmailProvider,
    },
    EmailService,
  ],
  exports: [EmailService],
})
export class EmailModule {}
