import axios from "axios";

export function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:6000").replace(/\/$/, "");
}

const http = axios.create({ timeout: 15000 });

/** Node fetch blocks port 6000 (X11). Axios uses http and can reach the API. */
export async function getPublicJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const { data } = await http.get<T>(`${apiBase()}${path}`);
    return data;
  } catch {
    return fallback;
  }
}
