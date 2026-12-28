import "@/komekdesk/host/init";
import { listOperatorsWithAccess } from "@/komekdesk/host/operator-directory";
import { operatorDenied, requireOperator } from "@/komekdesk/host/route-guards";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const op = await requireOperator(req);
  if (!op) return operatorDenied();
  return Response.json(await listOperatorsWithAccess());
}
