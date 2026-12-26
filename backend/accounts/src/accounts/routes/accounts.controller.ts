import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import {
  addressRequestSchema,
  evalTokenRequestSchema,
  loginRequestSchema,
  profileUpdateSchema,
  signupRequestSchema,
} from '@twiggy/contracts';
import {
  AppError,
  bearerToken,
  parse,
  type Redis,
  rateLimit,
  requireServiceToken,
  SERVICE_HEADER,
} from '@twiggy/service-kit';
import type { Request } from 'express';
import { z } from 'zod';
import { config } from '../../config.js';
import { AccountsService } from '../rules/accounts.service.js';

export const REDIS = Symbol('redis');
const uuid = z.uuid();

@Controller()
export class AccountsController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  private async user(req: Request): Promise<string> {
    const token = bearerToken(req.header('authorization'));
    return (await this.accounts.authenticate(token)).userId;
  }

  /** For changes only the person may make: a connected assistant is refused. */
  private async owner(req: Request): Promise<string> {
    const token = bearerToken(req.header('authorization'));
    const { userId, scope } = await this.accounts.authenticate(token);
    if (scope === 'assistant')
      throw new AppError('FORBIDDEN', 'A connected assistant cannot change the account.');
    return userId;
  }

  @Post('tokens/assistant')
  async connectAssistant(@Req() req: Request) {
    return this.accounts.connectAssistant(await this.owner(req));
  }

  @Delete('tokens/assistant')
  @HttpCode(204)
  async disconnectAssistant(@Req() req: Request) {
    await this.accounts.disconnectAssistant(await this.owner(req));
  }

  @Post('api/eval/token')
  @HttpCode(200)
  async evalToken(@Body() body: unknown, @Req() req: Request) {
    await rateLimit(this.redis, `eval:${req.ip}`, config.EVAL_TOKENS_PER_MINUTE, 60);
    return this.accounts.evalToken(parse(evalTokenRequestSchema, body));
  }

  @Post('auth/signup')
  async signup(@Body() body: unknown, @Req() req: Request) {
    await rateLimit(this.redis, `signup:${req.ip}`, 10, 60);
    return this.accounts.signup(parse(signupRequestSchema, body));
  }

  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() body: unknown, @Req() req: Request) {
    const { email, password } = parse(loginRequestSchema, body);
    await rateLimit(this.redis, `login:${req.ip}:${email.toLowerCase()}`, 10, 60);
    return this.accounts.login(email, password);
  }

  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Req() req: Request) {
    await this.accounts.logout(bearerToken(req.header('authorization')));
  }

  @Get('profile')
  async profile(@Req() req: Request) {
    return this.accounts.profile(await this.user(req));
  }

  @Put('profile')
  async updateProfile(@Req() req: Request, @Body() body: unknown) {
    return this.accounts.updateProfile(await this.owner(req), parse(profileUpdateSchema, body));
  }

  @Get('addresses')
  async addresses(@Req() req: Request) {
    return { addresses: await this.accounts.listAddresses(await this.user(req)) };
  }

  @Post('addresses')
  async addAddress(@Req() req: Request, @Body() body: unknown) {
    const userId = await this.owner(req);
    return { addresses: await this.accounts.addAddress(userId, parse(addressRequestSchema, body)) };
  }

  @Post('addresses/:id/default')
  @HttpCode(200)
  async makeDefault(@Req() req: Request, @Param('id') id: string) {
    const userId = await this.owner(req);
    return { addresses: await this.accounts.makeDefault(userId, parse(uuid, id)) };
  }

  @Delete('addresses/:id')
  async removeAddress(@Req() req: Request, @Param('id') id: string) {
    const userId = await this.owner(req);
    return { addresses: await this.accounts.removeAddress(userId, parse(uuid, id)) };
  }

  @Post('internal/eaters')
  @HttpCode(200)
  eaters(@Req() req: Request, @Body() body: unknown) {
    requireServiceToken(req.header(SERVICE_HEADER), config.INTERNAL_SECRET);
    return this.accounts.eaters(parse(z.object({ ids: z.array(uuid).min(1).max(20) }), body).ids);
  }

  @Post('internal/introspect')
  @HttpCode(200)
  introspect(@Req() req: Request, @Body() body: unknown) {
    requireServiceToken(req.header(SERVICE_HEADER), config.INTERNAL_SECRET);
    return this.accounts.introspect(parse(z.object({ token: z.string() }), body).token);
  }
}
