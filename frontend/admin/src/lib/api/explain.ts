import { getApiError } from "./errors";

/**
 * Turn an API failure into something a person can act on: the field errors if
 * the server sent any, then its own message, then the caller's fallback.
 */
export function explain(error: unknown, fallback: string): string {
    const api = getApiError(error, fallback);

    const fields = Object.entries(api.fieldErrors).map(
        ([field, message]) => `${field}: ${message}`,
    );
    if (fields.length > 0) return fields.join(" · ");

    if (api.messages.length > 1) return api.messages.join(" · ");
    if (api.isNetworkError) return "Could not reach the server. Check your connection.";

    return api.message;
}
