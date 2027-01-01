import type { Prisma } from "@/generated/prisma/client";
import type { DbClient } from "./types";

export const enquiryModel = {
  create: (db: DbClient, data: Prisma.EnquiryCreateInput) => db.enquiry.create({ data }),
  list: (db: DbClient) => db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
};
