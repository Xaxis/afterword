import { preflight, tokenResponse } from "@/server/auth/oauth-http";

export const POST = tokenResponse;
export const OPTIONS = preflight;
