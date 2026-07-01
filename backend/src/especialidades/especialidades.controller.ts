import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateEspecialidadDto } from './dto/create-especialidad.dto';
import { EspecialidadesService } from './especialidades.service';

@Controller('especialidades')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EspecialidadesController {
  constructor(private readonly especialidadesService: EspecialidadesService) {}

  @Get()
  findAll() {
    return this.especialidadesService.findAll();
  }

  @Post()
  @Roles('ADMIN', 'SUPERADMIN')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateEspecialidadDto) {
    return this.especialidadesService.create(dto);
  }
}
