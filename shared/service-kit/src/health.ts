import { Controller, type DynamicModule, Get, Inject, Module } from '@nestjs/common';
import { AppError } from './errors.js';

export type ReadinessCheck = () => Promise<unknown>;
const CHECKS = Symbol('readiness-checks');

@Controller('health')
class HealthController {
  constructor(@Inject(CHECKS) private readonly checks: ReadinessCheck[]) {}

  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready() {
    try {
      await Promise.all(this.checks.map((check) => check()));
    } catch {
      throw new AppError('UPSTREAM_UNAVAILABLE', 'Not ready.');
    }
    return { status: 'ok' };
  }
}

@Module({})
export class HealthModule {
  static with(checks: ReadinessCheck[]): DynamicModule {
    return {
      module: HealthModule,
      controllers: [HealthController],
      providers: [{ provide: CHECKS, useValue: checks }],
    };
  }
}
