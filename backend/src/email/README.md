# Email Service

## Email Provider

The email service uses **ZeptoMail** as the single provider, calling the ZeptoMail HTTP API directly via native `fetch` (no SDK dependency).

## Environment Variables

- `EMAIL_FROM_NAME` — Display name for the sender (default: "grotutor")
- `EMAIL_FROM_ADDRESS` — Sender email address (required)
- `ZEPTOMAIL_API_URL` — ZeptoMail API endpoint (optional, defaults to `https://api.zeptomail.in/v1.1/email`; use `https://api.zeptomail.com/v1.1/email` for the non-India datacentre)
- `ZEPTOMAIL_TOKEN` — "Send Mail" API token from the ZeptoMail console (required); store the raw token **without** the `Zoho-enczapikey ` prefix — the provider adds it automatically

## Template Structure

All templates use Handlebars partials:
- `partials/header.hbs` - Common header with branding
- `partials/footer.hbs` - Common footer with copyright

Each template only contains its unique content between the header and footer.
