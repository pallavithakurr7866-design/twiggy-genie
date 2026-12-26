import { fileURLToPath } from 'node:url';
import { Logger, Module } from '@nestjs/common';
import { HealthModule, openDatabase, startService } from '@twiggy/service-kit';
import { config } from './config.js';
import { MenuController } from './menu/routes/menu.controller.js';
import { DB, MenuService } from './menu/rules/menu.service.js';
import { importDataset } from './menu/store/importer.js';
import * as schema from './menu/store/schema.js';

const db = await openDatabase({
  url: config.DATABASE_URL,
  schema,
  migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)),
  name: 'catalog',
});
const report = await importDataset(db, config.DATA_DIR);
new Logger('import').log(
  `${report.changed ? 'imported' : 'unchanged'}: ${report.restaurants} restaurants, ${report.dishes} dishes`,
);

@Module({
  imports: [HealthModule.with([() => db.$client.query('select 1')])],
  controllers: [MenuController],
  providers: [MenuService, { provide: DB, useValue: db }],
})
class CatalogModule {}

await startService('catalog', CatalogModule, config.PORT);
