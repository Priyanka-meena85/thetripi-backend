import { z } from "zod";
import { dateFromIso, isIsoDate } from "@/lib/dates";
import { PhoneSchema } from "@/lib/phone";

/** Request contracts. The frontend can mirror these (same zod version) for client-side validation. */

const IsoDate = z
  .string()
  .refine(isIsoDate, "Use YYYY-MM-DD")
  .transform((s) => dateFromIso(s));

const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug").max(100);
const Name = z.string().trim().min(2, "Enter your name").max(80);
const Email = z.string().trim().toLowerCase().email("Enter a valid email").max(120);

export const OtpSendBody = z.object({ phone: PhoneSchema });
export const OtpVerifyBody = z.object({ phone: PhoneSchema, code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code") });

export const UpdateMeBody = z
  .object({ name: Name.nullable().optional(), email: Email.nullable().optional() })
  .refine((v) => v.name !== undefined || v.email !== undefined, "Nothing to update");

export const PackagesQuery = z.object({
  state: Slug.optional(),
  region: z.enum(["india", "international"]).optional(),
});

export const DeparturesQuery = z.object({
  from: IsoDate.optional(),
  to: IsoDate.optional(),
  package: Slug.optional(),
});

export const TravellerDetail = z.object({
  name: Name,
  age: z.number().int().min(0).max(120).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

export const CreateBookingBody = z
  .object({
    departureId: z.string().min(1).max(64),
    travellers: z.number().int().min(1).max(10),
    contactName: Name,
    contactEmail: Email.optional(),
    travellerDetails: z.array(TravellerDetail).max(10).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((b) => !b.travellerDetails || b.travellerDetails.length === b.travellers, {
    message: "travellerDetails must list every traveller",
    path: ["travellerDetails"],
  });

export const EnquiryBody = z.object({
  name: Name,
  phone: PhoneSchema,
  email: Email.optional(),
  message: z.string().trim().max(2000).optional(),
  context: z.string().trim().max(200).optional(),
});

export const BookingRefParam = z.string().regex(/^TTP-[A-Z0-9]{6}$/, "Invalid booking reference");

// Admin
export const AdminCreateDeparturesBody = z.object({
  packageSlug: Slug,
  dates: z.array(IsoDate).min(1).max(100),
  capacity: z.number().int().min(1).max(500),
  pricePaise: z.number().int().positive().optional(),
});
export const AdminUpdateDepartureBody = z.object({
  capacity: z.number().int().min(0).max(500).optional(),
  status: z.enum(["OPEN", "CLOSED", "CANCELLED"]).optional(),
  pricePaise: z.number().int().positive().nullable().optional(),
});
export const AdminBookingsQuery = z.object({
  status: z.enum(["PENDING_PAYMENT", "CONFIRMED", "EXPIRED", "CANCELLED"]).optional(),
  departureId: z.string().max(64).optional(),
});
export const AdminPackageStatusBody = z.object({ status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]) });
