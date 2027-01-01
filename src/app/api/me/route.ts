import * as c from "@/controllers/auth.controller";
import { route } from "@/lib/http";

export const GET = route(c.me);
export const PATCH = route(c.updateMe);
