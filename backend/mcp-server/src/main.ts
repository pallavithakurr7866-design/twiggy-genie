import { Module } from '@nestjs/common';
import { HealthModule, openRedis, startService } from '@twiggy/service-kit';
import { config } from './config.js';
import { McpController, REDIS } from './tools/routes/mcp.controller.js';

const redis = await openRedis(config.REDIS_URL);

@Module({
  imports: [HealthModule.with([() => redis.ping()])],
  controllers: [McpController],
  providers: [{ provide: REDIS, useValue: redis }],
})
class McpModule {}

await startService('mcp', McpModule, config.PORT);
