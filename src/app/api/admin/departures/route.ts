import * as c from "@/controllers/admin.controller";
import { route } from "@/lib/http";

export const POST = route(c.createDepartures);
