import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { HealthModule, openDatabase, startService } from '@twiggy/service-kit';
import { CartController } from './cart/routes/cart.controller.js';
import { CartService } from './cart/rules/cart.service.js';
import { config } from './config.js';
import { GroupsController } from './groups/routes/groups.controller.js';
import { GroupsService } from './groups/rules/groups.service.js';
import { OrdersController } from './orders/routes/orders.controller.js';
import { OrdersService } from './orders/rules/orders.service.js';
import { Simulator } from './orders/rules/simulator.js';
import { DB } from './shared/store/clients.js';
import * as schema from './shared/store/schema.js';

const db = await openDatabase({
  url: config.DATABASE_URL,
  schema,
  migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)),
  name: 'ordering',
});

@Module({
  imports: [HealthModule.with([() => db.$client.query('select 1')])],
  controllers: [CartController, GroupsController, OrdersController],
  providers: [CartService, GroupsService, OrdersService, Simulator, { provide: DB, useValue: db }],
})
class OrderingModule {}

await startService('ordering', OrderingModule, config.PORT);
