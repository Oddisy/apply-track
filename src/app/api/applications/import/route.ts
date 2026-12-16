import { applicationImportRequest } from "@/features/applications/import-server";

export function POST(request: Request) { return applicationImportRequest(request); }
