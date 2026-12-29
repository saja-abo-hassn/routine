import { Router, type RequestHandler } from 'express';
import { createAuthRouter, type AuthRouterDeps } from './auth.routes.js';
import {
  createCulturePillarRouter,
  type CulturePillarRouterDeps,
} from './culture-pillar.routes.js';
import { createDashboardRouter, type DashboardRouterDeps } from './dashboard.routes.js';
import { createHealthRouter } from './health.js';
import {
  createHealthPillarRouter,
  type HealthPillarRouterDeps,
} from './health-pillar.routes.js';
import { createRoutineRouter, type RoutineRouterDeps } from './routine.routes.js';
import { createSocialRouter, type SocialRouterDeps } from './social.routes.js';
import {
  createSelfCarePillarRouter,
  type SelfCarePillarRouterDeps,
} from './self-care-pillar.routes.js';
import {
  createSpiritualPillarRouter,
  type SpiritualPillarRouterDeps,
} from './spiritual-pillar.routes.js';
import { createStreakRouter, type StreakRouterDeps } from './streak.routes.js';
import { createUserRouter, type UserRouterDeps } from './user.routes.js';
import { createWorkPillarRouter, type WorkPillarRouterDeps } from './work-pillar.routes.js';

export interface RouteDependencies {
  healthCheck?: RequestHandler;
  auth?: AuthRouterDeps;
  users?: UserRouterDeps;
  pillars?: {
    health?: HealthPillarRouterDeps;
    work?: WorkPillarRouterDeps;
    spiritual?: SpiritualPillarRouterDeps;
    selfCare?: SelfCarePillarRouterDeps;
    culture?: CulturePillarRouterDeps;
  };
  routine?: RoutineRouterDeps;
  streaks?: StreakRouterDeps;
  dashboard?: DashboardRouterDeps;
  social?: SocialRouterDeps;
}

export function registerRoutes(deps: RouteDependencies = {}): Router {
  const router = Router();

  router.use(
    createHealthRouter(
      deps.healthCheck ??
        ((_request, response) => {
          response.status(503).json({
            status: 'degraded',
            service: 'routine-api',
            dependencies: { database: 'unavailable' },
            checkedAt: new Date().toISOString(),
          });
        }),
    ),
  );

  if (deps.auth) router.use(createAuthRouter(deps.auth));
  if (deps.users) router.use(createUserRouter(deps.users));

  if (deps.pillars?.health) router.use(createHealthPillarRouter(deps.pillars.health));
  if (deps.pillars?.work) router.use(createWorkPillarRouter(deps.pillars.work));
  if (deps.pillars?.spiritual) router.use(createSpiritualPillarRouter(deps.pillars.spiritual));
  if (deps.pillars?.selfCare) router.use(createSelfCarePillarRouter(deps.pillars.selfCare));
  if (deps.pillars?.culture) router.use(createCulturePillarRouter(deps.pillars.culture));

  if (deps.routine) router.use(createRoutineRouter(deps.routine));
  if (deps.streaks) router.use(createStreakRouter(deps.streaks));
  if (deps.dashboard) router.use(createDashboardRouter(deps.dashboard));
  if (deps.social) router.use(createSocialRouter(deps.social));

  return router;
}
