import { Body, Controller, Get, HttpCode, Inject, Param, Post, Req } from '@nestjs/common';
import { dishIdSchema } from '@twiggy/contracts';
import { parse } from '@twiggy/service-kit';
import type { Request } from 'express';
import { z } from 'zod';
import { caller } from '../../shared/store/clients.js';
import { GroupsService } from '../rules/groups.service.js';

const code = z.string().regex(/^[\w-]{16}$/);
const change = z.object({ dish_id: dishIdSchema, quantity: z.int().min(0).max(50) });
const agree = z.object({
  confirmation_id: z.string().min(1).max(100),
  approve_high_value: z.boolean().default(false),
});

@Controller('groups')
export class GroupsController {
  constructor(@Inject(GroupsService) private readonly groups: GroupsService) {}

  @Post()
  create(@Req() req: Request) {
    return this.groups.create(caller(req));
  }

  @Get(':code')
  view(@Req() req: Request, @Param('code') id: string) {
    return this.groups.view(caller(req), parse(code, id));
  }

  @Post(':code/items')
  @HttpCode(200)
  set(@Req() req: Request, @Param('code') id: string, @Body() body: unknown) {
    const who = caller(req);
    const { dish_id, quantity } = parse(change, body);
    return this.groups.set(who, parse(code, id), dish_id, quantity);
  }

  @Post(':code/preview')
  @HttpCode(200)
  preview(@Req() req: Request, @Param('code') id: string) {
    return this.groups.preview(caller(req), parse(code, id));
  }

  @Post(':code/place')
  @HttpCode(200)
  place(@Req() req: Request, @Param('code') id: string, @Body() body: unknown) {
    const who = caller(req);
    const { confirmation_id, approve_high_value } = parse(agree, body);
    return this.groups.place(who, parse(code, id), confirmation_id, approve_high_value);
  }
}
