import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { CourseLanguagesController } from './course-languages.controller';
import { CourseLanguagesService } from './course-languages.service';

@Module({
  imports: [DatabaseModule],
  controllers: [CourseLanguagesController],
  providers: [CourseLanguagesService],
})
export class CourseLanguagesModule {}
