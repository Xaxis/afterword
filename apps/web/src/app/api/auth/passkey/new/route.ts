import { passkeyNewOptions } from "@/server/auth/passkey-flow";

export const POST = (req: Request) => passkeyNewOptions(req);
