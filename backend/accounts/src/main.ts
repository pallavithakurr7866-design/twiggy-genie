import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { HealthModule, openDatabase, openRedis, startService } from '@twiggy/service-kit';
import { AccountsController, REDIS } from './accounts/routes/accounts.controller.js';
import { AccountsService, DB } from './accounts/rules/accounts.service.js';
import * as schema from './accounts/store/schema.js';
import { config } from './config.js';

const db = await openDatabase({
  url: config.DATABASE_URL,
  schema,
  migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)),
  name: 'identity',
});
const redis = await openRedis(config.REDIS_URL);

@Module({
  imports: [HealthModule.with([() => db.$client.query('select 1'), () => redis.ping()])],
  controllers: [AccountsController],
  providers: [AccountsService, { provide: DB, useValue: db }, { provide: REDIS, useValue: redis }],
})
class IdentityModule {}

const app = await startService('identity', IdentityModule, config.PORT);
// Behind one reverse proxy: the client address is the last forwarded entry.
app.set('trust proxy', 1);
