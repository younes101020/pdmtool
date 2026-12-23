import { createAuthClient } from "better-auth/react";

const hubApiUrl = import.meta.env.VITE_HUB_API_URL ?? "http://127.0.0.1:3100";

export const authClient = createAuthClient({
  baseURL: `${hubApiUrl}/api/auth`,
  fetchOptions: {
    credentials: "include",
  },
});
