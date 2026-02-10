import "server-only";
import { createTRPCContext } from "@/server/trpc/init";
import { createCaller } from "@/server/trpc/root";

export const serverTrpc = async () => {
  const ctx = await createTRPCContext();
  return createCaller(ctx);
};
