import { passkeyOptions } from "@/server/auth/passkey-flow";

export const POST = (req: Request) => passkeyOptions(req);
