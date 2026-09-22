export class GoogleOAuthNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GoogleOAuthNotConfiguredError';
  }
}
