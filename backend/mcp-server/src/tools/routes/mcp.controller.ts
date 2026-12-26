import { createHash } from 'node:crypto';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { All, Controller, Inject, Logger, Req, Res } from '@nestjs/common';
import type { UserContext } from '@twiggy/contracts';
import {
  AppError,
  bearerToken,
  callService,
  type Redis,
  rateLimit,
  SERVICE_HEADER,
  serviceToken,
} from '@twiggy/service-kit';
import type { Request, Response } from 'express';
import { config } from '../../config.js';
import { buildServer } from '../rules/server.js';

export const REDIS = Symbol('redis');

const logger = new Logger('Mcp');
const node = toNodeHandler(
  createMcpHandler(buildServer, { onerror: (error) => logger.warn(error.message) }),
);

@Controller('mcp')
export class McpController {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  /** Checks the bearer token on every request, then hands over to the MCP SDK. */
  @All()
  async handle(@Req() req: Request, @Res() res: Response): Promise<void> {
    let session: { assertion: string; context: UserContext };
    let token: string;
    try {
      token = bearerToken(req.header('authorization'));
      const key = createHash('sha256').update(token).digest('hex').slice(0, 24);
      await rateLimit(this.redis, `mcp:${key}`, config.CALLS_PER_MINUTE, 60);
      session = await callService(config.IDENTITY_URL, '/internal/introspect', {
        body: { token },
        headers: { [SERVICE_HEADER]: serviceToken(config.INTERNAL_SECRET) },
      });
    } catch (error) {
      if (error instanceof AppError && error.code === 'UNAUTHENTICATED')
        res.setHeader('www-authenticate', 'Bearer realm="twiggy-genie"');
      throw error;
    }
    const auth = {
      token,
      clientId: session.context.sub,
      scopes: [],
      extra: { assertion: session.assertion, webApproval: session.context.approval_required },
    };
    await node(Object.assign(req, { auth }), res, req.method === 'POST' ? req.body : undefined);
  }
}
