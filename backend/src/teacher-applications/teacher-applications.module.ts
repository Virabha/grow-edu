import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { TeacherApplicationsController } from './teacher-applications.controller';
import { TeacherApplicationsService } from './teacher-applications.service';

@Module({
  imports: [DatabaseModule],
  controllers: [TeacherApplicationsController],
  providers: [TeacherApplicationsService],
})
export class TeacherApplicationsModule {}
