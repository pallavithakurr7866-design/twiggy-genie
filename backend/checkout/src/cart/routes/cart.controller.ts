import { Body, Controller, Delete, Get, HttpCode, Inject, Post, Req } from '@nestjs/common';
import { addToCartRequestSchema } from '@twiggy/contracts';
import { parse } from '@twiggy/service-kit';
import type { Request } from 'express';
import { caller } from '../../shared/store/clients.js';
import { CartService } from '../rules/cart.service.js';

@Controller('cart')
export class CartController {
  constructor(@Inject(CartService) private readonly carts: CartService) {}

  @Get()
  view(@Req() req: Request) {
    return this.carts.view(caller(req));
  }

  @Post('items')
  @HttpCode(200)
  change(@Req() req: Request, @Body() body: unknown) {
    const who = caller(req);
    return this.carts.change(who, parse(addToCartRequestSchema, body));
  }

  @Delete()
  clear(@Req() req: Request) {
    return this.carts.clear(caller(req));
  }
}
