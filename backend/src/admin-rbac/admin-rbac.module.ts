import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { PermissionsController } from './permissions/permissions.controller';
import { PermissionsService } from './permissions/permissions.service';
import { AdminRolesController } from './admin-roles/admin-roles.controller';
import { AdminRolesService } from './admin-roles/admin-roles.service';
import { AdminsController } from './admins/admins.controller';
import { AdminsService } from './admins/admins.service';

@Module({
  imports: [DatabaseModule],
  controllers: [PermissionsController, AdminRolesController, AdminsController],
  providers: [PermissionsService, AdminRolesService, AdminsService],
})
export class AdminRbacModule {}
