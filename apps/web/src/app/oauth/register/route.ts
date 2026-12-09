import { preflight, registerResponse } from "@/server/auth/oauth-http";

export const POST = registerResponse;
export const OPTIONS = preflight;
