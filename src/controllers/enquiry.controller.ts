import { EnquiryBody } from "@/contracts/requests";
import { clientIp, json, readJson } from "@/lib/http";
import * as enquiries from "@/services/enquiry.service";

export async function create(req: Request) {
  const body = await readJson(req, EnquiryBody);
  const e = await enquiries.createEnquiry(body, clientIp(req));
  return json({ ok: true, id: e.id }, { status: 201 });
}
