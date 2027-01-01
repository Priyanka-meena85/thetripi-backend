import * as c from "@/controllers/enquiry.controller";
import { route } from "@/lib/http";

export const POST = route(c.create);
