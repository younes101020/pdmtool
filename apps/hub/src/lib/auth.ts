import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: `${import.meta.env.VITE_HUB_API_URL ?? "http://127.0.0.1:3100"}/api/auth`,
  fetchOptions: { credentials: "include" },
});
