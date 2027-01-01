import { DeparturesQuery, PackagesQuery } from "@/contracts/requests";
import { json, readQuery } from "@/lib/http";
import { z } from "zod";
import { validate } from "@/lib/http";
import * as catalog from "@/services/catalog.service";
import { departureView, packageDetailView, packageSummaryView } from "@/views/serializers";

export async function listPackages(req: Request) {
  const q = readQuery(req, PackagesQuery);
  const rows = await catalog.listPackages(q);
  return json({ packages: rows.map((r) => packageSummaryView(r.pkg, r.departures)) });
}

export async function getPackage(_req: Request, slug: string) {
  const safeSlug = validate(z.string().regex(/^[a-z0-9-]{1,100}$/, "Invalid slug"), slug);
  const { pkg, departures } = await catalog.getPackage(safeSlug);
  return json({ package: packageDetailView(pkg, departures) });
}

export async function listDepartures(req: Request) {
  const q = readQuery(req, DeparturesQuery);
  const rows = await catalog.listDepartures({ from: q.from, to: q.to, packageSlug: q.package });
  const departures = rows.map(departureView);
  return json({ departures, dates: [...new Set(departures.map((d) => d.startDate))] });
}
