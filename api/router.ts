import { authRouter } from "./auth-router";
import { catalogRouter } from "./catalog-router";
import { adminRouter } from "./admin-router";
import { storageRouter } from "./storage-router";
import { analyticsRouter } from "./analytics-router";
import { ratingsRouter } from "./ratings-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  catalog: catalogRouter,
  admin: adminRouter,
  storage: storageRouter,
  analytics: analyticsRouter,
  ratings: ratingsRouter,

  // TODO: add feature routers here, e.g.
  // todo: createRouter({
  //   list: publicQuery.query(() => findTodos()),
  // }),
});

export type AppRouter = typeof appRouter;
