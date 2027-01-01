import * as c from "@/controllers/booking.controller";
import { route } from "@/lib/http";

export const GET = route(c.listMine);
export const POST = route(c.create);
