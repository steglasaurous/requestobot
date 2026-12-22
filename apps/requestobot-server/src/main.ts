import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WsAdapter } from '@nestjs/platform-ws';
import { ConfigService } from '@nestjs/config';
import { isMainThread } from 'worker_threads';
import { ImportWorkerModule } from './import-worker.module';
import { SongImporterManagerService } from './modules/song-store/services/song-importer-manager.service';
import { Logger } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ApiModule } from './modules/api/api.module';
import { CommandFactory } from 'nest-commander';
import { CliCommandsModule } from './modules/cli-commands/cli-commands.module';
import { AuthModule } from './modules/auth/auth.module';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { isAllowedCorsOrigin, parseCorsOrigins } from './cors-origins';
import { NextFunction, Request, Response } from 'express';

async function bootstrap() {
  if (isMainThread && process.argv[2] == '--serve') {
    console.log('NODE_ENV', { nodeEnv: process.env.NODE_ENV });

    const app = await NestFactory.create(AppModule);
    app.useWebSocketAdapter(new WsAdapter(app));
    const config = app.get(ConfigService);
    const isProduction = process.env.NODE_ENV === 'production';
    const allowedOrigins = parseCorsOrigins(config.get<string>('CORS_ORIGINS'));

    app.use(
      helmet({
        // Swagger UI needs inline scripts/styles in non-production environments.
        contentSecurityPolicy: isProduction ? undefined : false,
      }),
    );
    app.enableCors({
      credentials: true,
      origin: (origin, callback) => {
        callback(null, isAllowedCorsOrigin(origin, allowedOrigins));
      },
    });
    app.use(cookieParser());

    const authRateLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
    });
    const devicePollRateLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 400,
      standardHeaders: true,
      legacyHeaders: false,
    });
    app.use('/auth/validate', authRateLimiter);
    app.use('/auth/refresh', authRateLimiter);
    app.use('/auth/logout', authRateLimiter);
    // DEPRECATED: rate limits for the legacy authorization-code login.
    // Remove with GET /auth/twitch, GET /auth/twitch/return, and GET /auth-code/:authCode
    // after clients use POST /auth/twitch/device and GET /auth/twitch/device/:loginId.
    // Do not mount this on the /auth/twitch prefix; that also matches device polling.
    app.use((req, res, next) => {
      if (
        req.path === '/auth/twitch' ||
        req.path === '/auth/twitch/return' ||
        req.path.startsWith('/auth-code/')
      ) {
        return authRateLimiter(req, res, next);
      }
      return next();
    });
    app.use('/auth/twitch/device', (req, res, next) => {
      if (req.method === 'POST') {
        return authRateLimiter(req, res, next);
      }
      return devicePollRateLimiter(req, res, next);
    });

    app.use('/metrics', (req: Request, res: Response, next: NextFunction) => {
      const metricsToken = config.get<string>('METRICS_TOKEN');
      if (!metricsToken) {
        if (isProduction) {
          res.status(401).send('Unauthorized');
          return;
        }
        next();
        return;
      }

      const authorization = req.headers.authorization ?? '';
      const bearerToken = authorization.replace(/^Bearer\s+/i, '');
      const queryToken =
        typeof req.query.token === 'string' ? req.query.token : '';
      if (bearerToken === metricsToken || queryToken === metricsToken) {
        next();
        return;
      }

      res.status(401).send('Unauthorized');
    });

    if (!isProduction) {
      const swaggerConfig = new DocumentBuilder()
        .setTitle('Requestobot API')
        .setDescription('The Requestobot API')
        .setVersion('1.4.2') // FIXME: update this to actual version - find a way to link to package.json version if possible.
        .addCookieAuth('jwt')
        .build();
      const document = SwaggerModule.createDocument(app, swaggerConfig, {
        include: [ApiModule, AuthModule],
      });
      SwaggerModule.setup('api', app, document);
    }

    const logger = app.get(Logger);
    const port = config.get('PORT') ?? 3000;
    logger.log(`Starting server on port ${port}`);

    await app.listen(port);
  } else if (isMainThread) {
    // Assume a CLI run.
    await CommandFactory.run(CliCommandsModule);
  } else {
    // This is VERY simplistic for now - if started as a worker, assume it's to
    // execute importers.  Run the importers, then when finished, exit.
    const app = await NestFactory.createApplicationContext(ImportWorkerModule);
    const logger = new Logger('worker-main');
    const songImporterManagerService = app.get<SongImporterManagerService>(
      SongImporterManagerService,
    );
    await songImporterManagerService.runImporters();
    logger.log('Worker: Finished running importers. Shutting down worker.');
    await app.close();
  }
}
bootstrap();
