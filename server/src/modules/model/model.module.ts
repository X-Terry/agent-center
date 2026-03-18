import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelConnection } from './entities/model-connection.entity';
import { ModelController } from './model.controller';
import { ModelService } from './model.service';

@Module({
    imports: [TypeOrmModule.forFeature([ModelConnection])],
    controllers: [ModelController],
    providers: [ModelService],
    exports: [ModelService],
})
export class ModelModule { }
