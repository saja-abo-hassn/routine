import type { RequestHandler } from 'express';
import { createApp, type AppOptions } from './app.js';
import type { Environment } from './config/env.js';
import { parseAllowedOrigins } from './config/env.js';
import { getMongooseDatabaseStatus } from './config/db.js';
import { createMailer } from './config/mailer.js';
import { createHealthController } from './controllers/health-controller.js';
import { createAuthenticateMiddleware } from './middleware/authenticate.js';
import {
  MongoosePasswordResetTokenRepository,
  MongooseRefreshTokenRepository,
  MongooseUserRepository,
} from './repositories/auth.repository.js';
import { MongooseCultureRepository } from './repositories/culture.repository.js';
import { MongooseHealthRepository } from './repositories/health.repository.js';
import {
  MongooseRoutineRepository,
  MongooseStreakRepository,
} from './repositories/routine.repository.js';
import { MongooseSelfCareRepository } from './repositories/self-care.repository.js';
import { MongooseSocialRepository } from './repositories/social.repository.js';
import { MongooseSpiritualRepository } from './repositories/spiritual.repository.js';
import { MongooseWorkRepository } from './repositories/work.repository.js';
import { AuthService } from './services/auth.service.js';
import { CultureService } from './services/culture.service.js';
import { DashboardService } from './services/dashboard.service.js';
import { HealthService } from './services/health.service.js';
import { RoutineService } from './services/routine.service.js';
import { SelfCareService } from './services/self-care.service.js';
import { SocialService } from './services/social.service.js';
import { SpiritualService } from './services/spiritual.service.js';
import { StreakService } from './services/streak.service.js';
import { UserService } from './services/user.service.js';
import { WorkService } from './services/work.service.js';

export interface RuntimeAppOptions {
  ensureDatabase?: RequestHandler;
}

export function createRuntimeApp(env: Environment, options: RuntimeAppOptions = {}) {
  const userRepo = new MongooseUserRepository();
  const refreshTokenRepo = new MongooseRefreshTokenRepository();
  const resetTokenRepo = new MongoosePasswordResetTokenRepository();
  const healthRepo = new MongooseHealthRepository();
  const workRepo = new MongooseWorkRepository();
  const spiritualRepo = new MongooseSpiritualRepository();
  const selfCareRepo = new MongooseSelfCareRepository();
  const cultureRepo = new MongooseCultureRepository();
  const routineRepo = new MongooseRoutineRepository();
  const streakRepo = new MongooseStreakRepository();
  const socialRepo = new MongooseSocialRepository();

  const mailer = createMailer({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  });

  const authService = new AuthService(userRepo, refreshTokenRepo, resetTokenRepo, mailer, {
    webOrigin: env.WEB_ORIGIN,
    jwtAccessSecret: env.JWT_ACCESS_SECRET,
    jwtRefreshSecret: env.JWT_REFRESH_SECRET,
    jwtAccessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    jwtRefreshExpiresDays: env.JWT_REFRESH_EXPIRES_DAYS,
    passwordResetExpiresMinutes: env.PASSWORD_RESET_EXPIRES_MINUTES,
  });

  const userService = new UserService(userRepo);
  const healthService = new HealthService(healthRepo);
  const workService = new WorkService(workRepo, userRepo);
  const spiritualService = new SpiritualService(spiritualRepo);
  const selfCareService = new SelfCareService(selfCareRepo, userRepo);
  const cultureService = new CultureService(cultureRepo);
  const streakService = new StreakService(streakRepo, userRepo);
  const routineService = new RoutineService(routineRepo, streakService, userRepo, {
    healthRepo,
    healthService,
    workRepo,
    workService,
    selfCareRepo,
    selfCareService,
    cultureRepo,
    cultureService,
    spiritualRepo,
    spiritualService,
  });
  const dashboardService = new DashboardService({
    userRepo,
    healthService,
    workService,
    spiritualService,
    selfCareService,
    cultureService,
    routineService,
    streakService,
  });
  const socialService = new SocialService({
    socialRepo,
    userRepo,
    routineService,
    workRepo,
    healthRepo,
    selfCareRepo,
    cultureRepo,
    spiritualRepo,
  });

  const authenticate = createAuthenticateMiddleware(env.JWT_ACCESS_SECRET);
  const allowedOrigins = parseAllowedOrigins(env.WEB_ORIGIN, env.ADDITIONAL_WEB_ORIGINS);

  const appOptions: AppOptions = {
    webOrigin: allowedOrigins,
    healthCheck: createHealthController(getMongooseDatabaseStatus),
    ...(options.ensureDatabase ? { ensureDatabase: options.ensureDatabase } : {}),
    auth: {
      authService,
      cookieOptions: {
        isProduction: env.NODE_ENV === 'production',
        refreshExpiresDays: env.JWT_REFRESH_EXPIRES_DAYS,
      },
    },
    users: {
      userService,
      authenticate,
    },
    pillars: {
      health: { healthService, authenticate },
      work: { workService, authenticate },
      spiritual: { spiritualService, authenticate },
      selfCare: { selfCareService, authenticate },
      culture: { cultureService, authenticate },
    },
    routine: { routineService, authenticate },
    streaks: { streakService, userRepo, authenticate },
    dashboard: { dashboardService, authenticate },
    social: { socialService, authenticate },
  };

  return createApp(appOptions);
}
