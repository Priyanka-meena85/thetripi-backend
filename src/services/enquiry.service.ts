import { prisma } from "@/lib/db";
import { logger, maskPhone } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { enquiryModel } from "@/models/enquiry.model";

export async function createEnquiry(
  input: { name: string; phone: string; email?: string | undefined; message?: string | undefined; context?: string | undefined },
  ip: string,
) {
  limiters.enquiryPerIp.consume(`enquiry:${ip}`);
  const e = await enquiryModel.create(prisma, {
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    message: input.message ?? null,
    context: input.context ?? null,
    ip,
  });
  logger.info("enquiry_created", { id: e.id, phone: maskPhone(input.phone), context: input.context });
  return e;
}

export const listEnquiries = () => enquiryModel.list(prisma);
