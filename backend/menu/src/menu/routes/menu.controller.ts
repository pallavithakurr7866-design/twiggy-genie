import { Body, Controller, HttpCode, Inject, Param, Post, Req } from '@nestjs/common';
import {
  menuRequestSchema,
  quoteRequestSchema,
  restaurantIdSchema,
  searchRequestSchema,
} from '@twiggy/contracts';
import { parse, publicKeyFrom, USER_HEADER, verifyAssertion } from '@twiggy/service-kit';
import type { Request } from 'express';
import { config } from '../../config.js';
import { MenuService } from '../rules/menu.service.js';

const identityKey = publicKeyFrom(config.ASSERTION_PUBLIC_KEY);
const user = (req: Request) => verifyAssertion(req.header(USER_HEADER), identityKey);

@Controller()
export class MenuController {
  constructor(@Inject(MenuService) private readonly menus: MenuService) {}

  @Post('search')
  @HttpCode(200)
  search(@Req() req: Request, @Body() body: unknown) {
    return this.menus.search(user(req), parse(searchRequestSchema, body));
  }

  @Post('restaurants/:id/menu')
  @HttpCode(200)
  menu(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const restaurantId = parse(restaurantIdSchema, id);
    return this.menus.menu(user(req), restaurantId, parse(menuRequestSchema, body));
  }

  @Post('quote')
  @HttpCode(200)
  quote(@Req() req: Request, @Body() body: unknown) {
    return this.menus.quote(user(req), parse(quoteRequestSchema, body).items);
  }
}
