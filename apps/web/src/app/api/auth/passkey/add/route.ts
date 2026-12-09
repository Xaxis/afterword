import { passkeyAdd } from "@/server/auth/passkey-flow";

export const POST = (req: Request) => passkeyAdd(req);
