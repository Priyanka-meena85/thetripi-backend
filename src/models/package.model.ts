import type { DbClient } from "./types";

export const packageModel = {
  listPublished: (db: DbClient, filter: { state?: string | undefined; region?: string | undefined }) =>
    db.package.findMany({
      where: { status: "PUBLISHED", state: filter.state, region: filter.region },
      orderBy: [{ state: "asc" }, { basePricePaise: "asc" }],
    }),

  findPublishedBySlug: (db: DbClient, slug: string) =>
    db.package.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: { itinerary: { orderBy: { day: "asc" } } },
    }),

  findBySlug: (db: DbClient, slug: string) => db.package.findUnique({ where: { slug } }),
};
