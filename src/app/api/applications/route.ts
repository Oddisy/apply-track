import { applicationRequest } from "@/features/applications/server";

export function GET(request: Request) {
  return applicationRequest(request);
}

export function POST(request: Request) {
  return applicationRequest(request);
}
