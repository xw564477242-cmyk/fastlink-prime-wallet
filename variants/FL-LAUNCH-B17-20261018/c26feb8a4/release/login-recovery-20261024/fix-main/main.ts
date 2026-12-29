import { ConfigService } from '@nestjs/config';
import { preparationFence } from './preparation-fence';
import { reportStartupFailure } from './safe-startup-diagnostics';
import { startWindowBudget } from './b17-runtime-budget';
import { previewMode, validatePreviewEnvironment, expectedLaunchRole } from './preview-profile';
import { previewBoundary } from './preview-readonly-boundary';
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter, NestExpressApplication } from '@nestjs/platform-express';
import express = require('express');
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { assertLaunchProfile, launchBoundary } from './request-boundary';
import { resolveCorsOrigins, createCorsOriginValidator } from '../config/cors-origin';
import { rawClient } from './b10-transactions';
import { PrismaService } from '../prisma/prisma.service';

// No fallback to old main/AppModule; validation occurs before module import/initialization.
let startupStage='FIXED_PROFILE_VALIDATION';
let startupApp: { close: () => Promise<unknown> } | undefined;
let startupPrisma: { $disconnect: () => Promise<unknown> } | undefined;
let cleanupBudget: () => void = () => {};
async function bootstrap() {
  if (previewMode(process.env)) validatePreviewEnvironment(process.env);
  assertLaunchProfile(process.env.FASTLINK_LAUNCH_PROFILE, process.env.FASTLINK_ENVIRONMENT);
  const packageIdentity = require('./recovery-package-identity.json');
  if (!['ADMIN_ONLY','WALLET_ONLY'].includes(packageIdentity.scope)
      || process.env.FASTLINK_PREVIEW_SCOPE !== packageIdentity.scope
      || process.env.FASTLINK_RECOVERY_PACKAGE_ID !== packageIdentity.packageId
      || process.env.RAILWAY_SERVICE_ID !== packageIdentity.serviceId
      || process.env.RAILWAY_ENVIRONMENT_ID !== packageIdentity.environmentId
      || process.env.RAILWAY_PROJECT_ID !== packageIdentity.projectId
      || !/^[a-f0-9]{64}$/.test(process.env.FASTLINK_RECOVERY_PACKAGE_MANIFEST_SHA ?? ''))
    throw Error('RECOVERY_PACKAGE_BINDING_REFUSED');
  const origins = resolveCorsOrigins(process.env.CORS_ORIGIN ?? '', process.env.FASTLINK_ENVIRONMENT!);
  let shuttingDown = false;
  let shutdownReason: 'SIGTERM' | 'SIGINT' | 'DEADLINE' | null = null;
  const deadlineTimer: { handle?: NodeJS.Timeout } = {};
  const emitShutdown = (phase: string, fields: Record<string, unknown> = {}) => {
    process.stdout.write(JSON.stringify({ type: previewMode(process.env)?'PREVIEW_SHUTDOWN_PHASE':'B10_SHUTDOWN_PHASE', phase,
      reason: shutdownReason, pid: process.pid, pid1: process.pid === 1, ...fields }) + '\n');
  };
  const markShutdown = (reason: 'SIGTERM' | 'SIGINT' | 'DEADLINE') => {
    if (shuttingDown) return;
    shuttingDown = true;
    shutdownReason = reason;
    if (deadlineTimer.handle) clearTimeout(deadlineTimer.handle);
    emitShutdown('ADMISSION_STOP');
  };
  let budgetApp: NestExpressApplication | undefined;
  const stopB17Meter = startWindowBudget(process.env, reason => {
    markShutdown('DEADLINE');
    const fallback = setTimeout(() => process.exit(78), 15_000); fallback.unref();
    process.stdout.write(JSON.stringify({type:'B17_BUDGET_CLOSE',reason})+'\n');
    void (budgetApp ? budgetApp.close() : Promise.resolve()).then(() => process.exit(0), () => process.exit(78));
  });
  cleanupBudget = stopB17Meter;
  const prepareFence = preparationFence(process.env,{
    now:()=>Date.now(),schedule:(action,delay)=>setTimeout(action,delay),cancel:handle=>clearTimeout(handle as NodeJS.Timeout),
  },()=>{
    markShutdown('DEADLINE');
    process.stdout.write(JSON.stringify({type:'PREPARATION_HARD_STOP',reason:'MONTH_NOT_BOUND_BEFORE_APPROVED_PREPARATION_DEADLINE'})+'\n');
    const fallback=setTimeout(()=>process.exit(78),15000);fallback.unref();
    void (budgetApp?budgetApp.close():Promise.resolve()).then(()=>process.exit(0),()=>process.exit(78));
  });
  cleanupBudget = () => {stopB17Meter();prepareFence.clear();};
  const server = express();
  server.use((_req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (shuttingDown) { res.status(503).json({ statusCode: 503, code: 'B10_SHUTTING_DOWN' }); return; }
    next();
  });
  if (previewMode(process.env)) server.use(previewBoundary(process.env.FASTLINK_PREVIEW_GATEWAY_PROOF!));
  server.disable('x-powered-by');
  server.set('case sensitive routing', true); server.set('strict routing', true);
  server.use(launchBoundary(process.env.FASTLINK_LAUNCH_PROFILE, process.env.FASTLINK_ENVIRONMENT, origins));
  server.use(helmet());
  const { LaunchModule } = await import('./launch.module');
  startupStage='APP_CREATE';
  const app = await NestFactory.create<NestExpressApplication>(LaunchModule, new ExpressAdapter(server), { logger: false, abortOnError: false });
  budgetApp = app;
  startupApp = app;
  startupPrisma = rawClient(app.get(PrismaService));
  app.enableCors({ origin: createCorsOriginValidator(origins), credentials: true,
    allowedHeaders: ['Authorization', 'Content-Type', 'X-CSRF-Token', 'X-Trace-Id', 'Traceparent'], exposedHeaders: ['X-Trace-Id'] });
  app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    const supplied = req.header('x-trace-id');
    const trace = supplied && /^[A-Za-z0-9._:-]{8,128}$/.test(supplied) ? supplied : randomUUID();
    req.headers['x-trace-id'] = trace; res.setHeader('X-Trace-Id', trace); next();
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
  // Locked Nest 11.1.28 exits only after all hooks resolve; no PID1 self-signal.
  app.enableShutdownHooks(['SIGTERM', 'SIGINT'], { useProcessExit: true });
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Launch port refused');
  startupStage='APP_INIT';await app.init();
  // Observe the real lifecycle method and preserve its actual disconnect result.
  const prisma = rawClient(app.get(PrismaService));
  let prismaDisconnected = false;
  const originalDestroy = prisma.onModuleDestroy.bind(prisma);
  prisma.onModuleDestroy = async () => {
    emitShutdown('PRISMA_DISCONNECT_BEGIN');
    await originalDestroy();
    prismaDisconnected = true;
    emitShutdown('PRISMA_DISCONNECT_ACK');
  };
  const observed = prisma as PrismaService & { onApplicationShutdown: (signal?: string) => Promise<void> };
  observed.onApplicationShutdown = async () => {
    clearInterval(leaseTimer);
    stopB17Meter();
    prepareFence.clear();
    const httpListening = Boolean(app.getHttpServer().listening);
    if (!prismaDisconnected || httpListening) {
      emitShutdown('CLOSE_FAILED', { prismaDisconnected, httpListening });
      throw new Error('B10 shutdown boundary incomplete');
    }
    emitShutdown('LIFECYCLE_COMPLETE', { prismaDisconnected, httpListening });
  };
  process.prependOnceListener('SIGTERM', () => markShutdown('SIGTERM'));
  process.prependOnceListener('SIGINT', () => markShutdown('SIGINT'));
  startupStage='RUNTIME_IDENTITY';
    const readRuntime = () => prisma.$queryRaw `SELECT session_user AS role,current_database() AS database,current_schema() AS schema,rolsuper AS superuser,rolbypassrls AS bypass,rolcreaterole AS "createRole",rolvaliduntil AS "validUntil",oid::int AS "roleOID" FROM pg_catalog.pg_roles WHERE rolname=session_user`;
    const rows = await readRuntime();
    const r = rows[0];
    if (rows.length !== 1 || r.role !== expectedLaunchRole(process.env) || r.database !== 'postgres' || r.schema !== 'public' || r.superuser || r.bypass || r.createRole)
        throw Error('B10 runtime identity refused');
    const initialLeaseCap = Date.parse(process.env.B10_DEADLINE ?? '');
    let leaseRefreshing = false;
    const applyLease = (identity) => {
        const value = new Date(identity.validUntil).getTime();
        if (identity.role !== process.env.FASTLINK_PREVIEW_RUNTIME_ROLE || identity.database !== 'postgres'
            || identity.schema !== 'public' || identity.superuser || identity.bypass || identity.createRole
            || !Number.isFinite(value) || value > initialLeaseCap || value <= Date.now())
            throw Error('MONTH_ROLE_LEASE_REFUSED');
        prepareFence.observeRoleLease(value);
        const previous = process.env.B10_DEADLINE;
        process.env.B10_DEADLINE = new Date(value).toISOString();
        app.get(ConfigService).set('B10_DEADLINE', process.env.B10_DEADLINE);
        if (previous !== process.env.B10_DEADLINE)
            process.stdout.write(JSON.stringify({type:'MONTH_LEASE_BOUND',until:process.env.B10_DEADLINE})+'\n');
    };
    applyLease(r);
    prepareFence.observeRoleLease(new Date(r.validUntil).getTime());
    if (r.role !== packageIdentity.role || r.roleOID !== packageIdentity.roleOID)
        throw Error('RECOVERY_ROLE_PACKAGE_MISMATCH');
    process.stdout.write(JSON.stringify({type:'RECOVERY_RUNTIME_BOUND',packageId:packageIdentity.packageId,
      scope:packageIdentity.scope,serviceId:packageIdentity.serviceId,environmentId:packageIdentity.environmentId,
      projectId:packageIdentity.projectId,packageManifestSHA:process.env.FASTLINK_RECOVERY_PACKAGE_MANIFEST_SHA,
      role:r.role,roleOID:r.roleOID,database:r.database,schema:r.schema,
      superuser:r.superuser,bypass:r.bypass,createRole:r.createRole,until:process.env.B10_DEADLINE,
      strictTLSConfigured:true,tlsNegotiationDetails:'NOT_RECORDED',databaseIdentityQuerySucceeded:true,sessionPoolerPort:5432,connectionLimit:1,preparationDeadlineUTC:process.env.B17_PREPARATION_DEADLINE_UTC,protectedMonthBound:prepareFence.monthBound()})+'\n');
    const leaseTimer = setInterval(async () => {
        if (leaseRefreshing || shuttingDown) return;
        leaseRefreshing = true;
        try { const current = await readRuntime(); if (current.length !== 1) throw Error('LEASE_MISSING'); applyLease(current[0]); }
        catch { /* Existing request-time role/lease checks deny access; never extend known expiry. */ }
        finally { leaseRefreshing = false; }
    }, 30000);
    leaseTimer.unref();
  if(process.platform!=='linux'||process.arch!==(previewMode(process.env)?'x64':'arm64')||(!previewMode(process.env)&&process.env.B10_FIXED_CONTAINER!=='B10_LOOPBACK_V1'))throw Error('B10 container refused');
  process.stdout.write(JSON.stringify({ type: previewMode(process.env)?'PREVIEW_PROCESS_BOUNDARY':'B10_PROCESS_BOUNDARY', pid: process.pid, ppid: process.ppid, pid1: process.pid === 1 }) + '\n');
  startupStage=previewMode(process.env)?'PREVIEW_BOUND_LISTEN':'LOOPBACK_CONTAINER_LISTEN';await app.listen(port, '0.0.0.0'); // Sole host publication is 127.0.0.1:4310.
  process.stdout.write(JSON.stringify({status:previewMode(process.env)?'PREVIEW_BACKEND_READY':'B10_BACKEND_READY',port,hostPublication:previewMode(process.env)?'APPROVED_PREVIEW_TARGET':'127.0.0.1:4310',environment:'DEV',dataEnvironment:'TEST',wholeProjectReady:false})+'\n');
  const remaining=Date.parse(process.env.B10_DEADLINE??'')-Date.now();if(!Number.isFinite(remaining)||remaining<=0)throw Error('B10 expired');
    const finishAtDeadline = () => {
        markShutdown('DEADLINE');
        if (process.env.FASTLINK_PREVIEW_DEPLOYMENT_PROFILE === 'B17_READONLY_MONTH_V1') {
            const last = setTimeout(() => process.exit(78), 15_000);
            last.unref();
        }
        void app.close().then(() => process.exit(0), () => {
            emitShutdown('CLOSE_FAILED', { category: 'APP_CLOSE_REJECTED' });
            process.exit(78);
        });
    };
    const armDeadline = () => {
        const left = Date.parse(process.env.B10_DEADLINE ?? '') - Date.now();
        if (!Number.isFinite(left) || left <= 0) { finishAtDeadline(); return; }
        deadlineTimer.handle = setTimeout(armDeadline, Math.min(left, 2_147_000_000));
    };
    armDeadline();
}
void bootstrap().catch((error: unknown) => reportStartupFailure(error,startupStage,{
  stopBudget:()=>cleanupBudget(),
  disconnectPrisma:startupPrisma?()=>startupPrisma!.$disconnect():undefined,
  closeApp:startupApp?()=>startupApp!.close():undefined,
  armFallback:(action,milliseconds)=>{const timer=setTimeout(action,milliseconds);timer.unref();return timer;},
  clearFallback:handle=>clearTimeout(handle as NodeJS.Timeout),
  markExit:code=>{process.exitCode=code;},forceExit:code=>process.exit(code),
},record=>process.stdout.write(JSON.stringify(record)+'\n')));
