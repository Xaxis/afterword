import { passkeyVerify } from "@/server/auth/passkey-flow";

export const POST = (req: Request) => passkeyVerify(req);
