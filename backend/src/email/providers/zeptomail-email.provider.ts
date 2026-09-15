import { Injectable, Logger } from "@nestjs/common";
import { AppConfigService } from "../../config";
import { IEmailProvider } from "./email-provider.interface";

@Injectable()
export class ZeptoMailEmailProvider implements IEmailProvider {
  private readonly logger = new Logger(ZeptoMailEmailProvider.name);

  constructor(private configService: AppConfigService) {
    const token = this.configService.zeptomailToken;
    if (!token || token.trim().length === 0) {
      throw new Error("ZEPTOMAIL_TOKEN is required to send email");
    }
  }

  async sendEmail(
    to: string,
    subject: string,
    html: string,
    fromName: string,
    fromAddress: string
  ): Promise<void> {
    if (!fromAddress || fromAddress.trim().length === 0) {
      throw new Error(
        "From address is required. Please set EMAIL_FROM_ADDRESS in your environment variables."
      );
    }

    if (!fromName || fromName.trim().length === 0) {
      throw new Error(
        "From name is required. Please set EMAIL_FROM_NAME in your environment variables."
      );
    }

    const rawToken = this.configService.zeptomailToken;
    const authHeader = rawToken.startsWith("Zoho-enczapikey ")
      ? rawToken
      : `Zoho-enczapikey ${rawToken}`;

    const body = JSON.stringify({
      from: { address: fromAddress.trim(), name: fromName.trim() },
      to: [{ email_address: { address: to } }],
      subject,
      htmlbody: html,
    });

    this.logger.debug(
      `Sending email via ZeptoMail from: ${fromName.trim()} <${fromAddress.trim()}> to: ${to}`
    );

    let response: Response;
    try {
      response = await fetch(this.configService.zeptomailApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body,
      });
    } catch (error) {
      this.logger.error(
        `Failed to reach ZeptoMail while sending to ${to}:`,
        error
      );
      throw error;
    }

    if (!response.ok) {
      const responseText = await response.text();
      this.logger.error(
        `ZeptoMail API error (${response.status} ${response.statusText}): ${responseText}`
      );
      throw new Error(
        `Failed to send email via ZeptoMail: ${response.status} ${response.statusText}`
      );
    }

    this.logger.log(`Email sent successfully to ${to} via ZeptoMail`);
  }
}
