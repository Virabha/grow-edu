import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { ProblemSetsController } from './problem-sets.controller';
import { ProblemSetsService } from './problem-sets.service';

@Module({
  imports: [DatabaseModule],
  controllers: [ProblemSetsController],
  providers: [ProblemSetsService],
  exports: [ProblemSetsService],
})
export class ProblemSetsModule {}
