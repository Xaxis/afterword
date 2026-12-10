import { startRecovery } from "@/server/auth/recovery";

export const POST = (req: Request) => startRecovery(req);
