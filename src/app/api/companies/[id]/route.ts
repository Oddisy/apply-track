import { companyRequest } from "@/features/companies/server";

async function handle(request: Request, context: RouteContext<"/api/companies/[id]">) {
  const { id } = await context.params;
  return companyRequest(request, id);
}

export { handle as GET, handle as PUT, handle as DELETE };
