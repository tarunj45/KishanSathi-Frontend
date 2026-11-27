import packageJson from "../../../package.json";

/** App version shown in Settings → About and on the Help page. */
export const APP_VERSION: string = packageJson.version;

/** Backend base URL (same convention as `auth-client.ts`). */
export const API_BASE: string =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
