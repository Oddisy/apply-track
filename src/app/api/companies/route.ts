import { companyRequest } from "@/features/companies/server";

export function GET(request: Request) {
  return companyRequest(request);
}

export function POST(request: Request) {
  return companyRequest(request);
}
