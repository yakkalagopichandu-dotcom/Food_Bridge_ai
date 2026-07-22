import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

/** Public (unauthenticated) API client — fine for browsing donations, stats, etc. */
export const api = axios.create({ baseURL: API_URL });

/**
 * Returns an axios instance with the Clerk session token attached.
 * Call from components via: const { getToken } = useAuth(); const client = await authedApi(getToken);
 */
export async function authedApi(getToken: () => Promise<string | null>) {
  const token = await getToken();
  return axios.create({
    baseURL: API_URL,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}
