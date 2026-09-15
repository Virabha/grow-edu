import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { HomeSectionsController } from './home-sections.controller';
import { HomeSectionsService } from './home-sections.service';
import { MenusController } from './menus.controller';
import { MenuItemsController } from './menu-items.controller';
import { MenusService } from './menus.service';

@Module({
  imports: [DatabaseModule],
  controllers: [
    HomeSectionsController,
    MenusController,
    MenuItemsController,
  ],
  providers: [HomeSectionsService, MenusService],
})
export class SiteBuilderModule {}
