import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { OrdersService } from './orders.service.js';

/** Stands in for the kitchen and the rider. */
@Injectable()
export class Simulator implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger('Simulator');
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), 1000);
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      await this.orders.advance();
    } catch (error) {
      this.logger.error(`could not advance orders: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }
}
