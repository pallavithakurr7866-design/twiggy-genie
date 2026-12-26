import 'reflect-metadata';
import { ConsoleLogger, type DynamicModule, Logger, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ErrorFilter } from './errors.js';
import { requestContext } from './request-context.js';

export async function startService(
  name: string,
  root: Type | DynamicModule,
  port: number,
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(root, {
    logger: new ConsoleLogger({ json: true, prefix: name }),
  });
  app.use(requestContext);
  app.useBodyParser('json', { limit: '64kb' });
  app.disable('x-powered-by');
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  await app.listen(port, '0.0.0.0');
  new Logger(name).log(`listening on ${port}`);
  return app;
}
