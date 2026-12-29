import { handleProcurementRequest } from '../server/procurement.ts';

export async function POST(request: Request): Promise<Response> {
  return handleProcurementRequest(request);
}
