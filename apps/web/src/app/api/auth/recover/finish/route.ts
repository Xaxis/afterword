import { finishRecovery } from "@/server/auth/recovery";

export const POST = (req: Request) => finishRecovery(req);
