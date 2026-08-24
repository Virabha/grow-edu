export const TEST_MAX_DEVICES = 2;

process.env.AUTH_MAX_DEVICES_PER_USER = String(TEST_MAX_DEVICES);

process.env.JITSI_DOMAIN = process.env.JITSI_DOMAIN ?? "https://8x8.vc";
process.env.JITSI_APP_ID =
  process.env.JITSI_APP_ID ?? "vpaas-magic-cookie-test";
process.env.JITSI_API_KEY_ID =
  process.env.JITSI_API_KEY_ID ?? "vpaas-magic-cookie-test/test-key";
process.env.JITSI_PRIVATE_KEY =
  process.env.JITSI_PRIVATE_KEY ??
  "-----BEGIN PRIVATE KEY-----\\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQClQiA69X0XK7Dl\\nmdoQyf8A1PLdDo+oPhwetmUW7I2h02hNyCJWlRiKuc0nXqGMG2nj7OcPhAdtjCte\\nKv18XjSp2RQJkZl183VMlaieogztHmeLpe/IDNYAX61AxBNATkH1GVEyj0Vx+jnI\\nUuPGDvl3PA4oKgmV2AHYacRfGSWci/QYlxUXzKAO/hfDnahvsIwH1awR1bAaV5aR\\nxMKjXC09c3R2nqWITvKw6T+yGpBSqjUlzS1g7vvbqJ63UrT1nqrXDgeGeqan+zqL\\nnAqsj4lFfF6sCFBm8voyp9fOTPH6XJb76AsgyE7ay1tHL0zMvt30s4rwiHv5BWk2\\nriiGUIkBAgMBAAECggEAQi3yBEptFstbYwcyychqw2WEALylEQYWcsIuR3jh2y1z\\nNrrv7WZ11pBDtQFzhk0wIaOsgI0qAFfCwkpLCvQa+O3C1XYmU5L0pX/FcAmLTaYA\\nZ29DUAS76phmJGqhHv538XR7DNlNQTCo1S1Eo/s5MeOt862p+wTu8ECi8EZ8xmys\\nyBXLPhs7zcx+CcVHsQvNuCOza0GwEGZ+6ezvOhNxr19h+4D/+C6dw8dv2u6cwA4D\\nyRaKdfXkxmihUfGz+gJx7y+KNTB5Xtsj4qEZeCzRss6QzIB2Wg7DUQGUgQlnN1JX\\nwa9aU9VLeQbqDwlVW09D5JUP4G/kWjE4Oud5QS+bVQKBgQDRB7thl/TfcktTO7EG\\nv7Y6eWl7jDZ29UfkIZGDCt/lXz+Bw9BQ8d+p8sQPU9uG9nloQTl8sybkKXDWJqRi\\niMO8kN2grr8pSxDBIeZU5qlCa2xL/6g0V2vj8g5mq5+9FrEmDWaZ1f0d5zlKQUtH\\nY5Eb4MPocpLaIQMmfcp37UcvRwKBgQDKZHTH73wzMeByybGupcogC1xN33UcbWws\\nhKqDE0tnki/+fhCilyuZmf582Pgx0u5nohQ+5Af+wunIDWX+vJUNS9eG6tMUafPN\\nRboAPnWHXDiEkqujW0wobT7b7bjDTczUQkEkeciX9nu6e9/IsbcHDTTCMD1vad4+\\nbdzZvpd5dwKBgG2RoP5SOfCap7NUecHw4iOamtlBMReAERQbKHxJSf2gxNhPfTXA\\n453g/DaQnWUMc61bazfbbMpykoweq1JfIEMKqLHeh6Osjna+P09HrXd8ecMImvH8\\n1TgiHLxiwBPM/kTVB3AiBFEVcCllOoGMRncXhXml/SZL4aveii/897BnAoGAH29Y\\n4BDnRoBRryJ6kXi4mx+Il6PEacTpD0UPwsoFZTHEeI+V/9rg77uGVlfQvNRZKQl4\\ngYgjYcNeUi8aj2U09Vq5QABLBpmqP1C8IfuRf5OoR5cMR5QPkRveroQOtW7pCHK9\\n8W9k441qDD3fNSm9FsBLWHnroNldpm6j5cH/fuMCgYAVmjYlb4aElDtAqQgvfd2K\\nMiv2N9Kh/+NFPGjZ4Dyp9uoeapWeJrnhsGEMUg7sya8ZDbBjNX+/bT4OtjjTAdDy\\nENqKL9lQiWVUlsP8IE5H/KvQFpupX25qK7LbIacTGN/xANQvQOwnkbQ0EETPfcXR\\nunTVzJ/FAaESOD+VjGIqLA==\\n-----END PRIVATE KEY-----\\n";
process.env.JITSI_APP_SECRET =
  process.env.JITSI_APP_SECRET ?? "test-jitsi-signing-secret";
process.env.JITSI_JAAS_WEBHOOK_SECRET =
  process.env.JITSI_JAAS_WEBHOOK_SECRET ?? "test-jaas-webhook-secret";
process.env.JAAS_ENABLED = process.env.JAAS_ENABLED ?? "true";
process.env.JITSI_PROSODY_WEBHOOK_SECRET =
  process.env.JITSI_PROSODY_WEBHOOK_SECRET ?? "test-prosody-webhook-secret";

export const TEST_BUNNY_LIBRARY_ID = "9999";
export const TEST_WEBHOOK_SECRET = "test-webhook-secret";

process.env.BUNNY_STREAM_LIBRARY_ID = TEST_BUNNY_LIBRARY_ID;
process.env.BUNNY_STREAM_API_KEY = "test-bunny-api-key";
process.env.WEBHOOK_SECRET = TEST_WEBHOOK_SECRET;
