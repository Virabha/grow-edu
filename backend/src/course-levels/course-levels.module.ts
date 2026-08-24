import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CourseLevelsController } from './course-levels.controller';
import { CourseLevelsService } from './course-levels.service';

@Module({
  imports: [DatabaseModule],
  controllers: [CourseLevelsController],
  providers: [CourseLevelsService],
})
export class CourseLevelsModule {}
