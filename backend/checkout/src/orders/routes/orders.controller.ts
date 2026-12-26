import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req } from '@nestjs/common';
import { orderIdSchema, placeOrderRequestSchema } from '@twiggy/contracts';
import { parse } from '@twiggy/service-kit';
import type { Request } from 'express';
import { z } from 'zod';
import { caller } from '../../shared/store/clients.js';
import { OrdersService } from '../rules/orders.service.js';

const approvalId = z.string().regex(/^[0-9a-f]{64}$/);

@Controller('orders')
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @Post('preview')
  @HttpCode(200)
  preview(@Req() req: Request) {
    return this.orders.preview(caller(req));
  }

  @Post()
  place(@Req() req: Request, @Body() body: unknown) {
    const who = caller(req);
    return this.orders.place(who, parse(placeOrderRequestSchema, body));
  }

  @Get()
  list(@Req() req: Request) {
    return this.orders.list(caller(req).user.sub);
  }

  @Get('approvals')
  approvals(@Req() req: Request) {
    return this.orders.pending(caller(req));
  }

  @Post('approvals/:id/approve')
  @HttpCode(200)
  approve(@Req() req: Request, @Param('id') id: string) {
    return this.orders.approve(caller(req), parse(approvalId, id));
  }

  @Post('approvals/:id/reject')
  @HttpCode(204)
  reject(@Req() req: Request, @Param('id') id: string) {
    return this.orders.reject(caller(req), parse(approvalId, id));
  }

  @Get(':id')
  get(@Req() req: Request, @Param('id') id: string) {
    const { user } = caller(req);
    return this.orders.get(user.sub, parse(orderIdSchema, id));
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@Req() req: Request, @Param('id') id: string) {
    const { user } = caller(req);
    return this.orders.cancel(user.sub, parse(orderIdSchema, id));
  }
}
