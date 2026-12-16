import { applicationRequest } from "@/features/applications/server";

async function handle(request: Request, context: RouteContext<"/api/applications/[id]">) {
  const { id } = await context.params;
  return applicationRequest(request, id);
}

export { handle as GET, handle as PUT, handle as DELETE };
