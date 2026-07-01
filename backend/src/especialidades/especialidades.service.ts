import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEspecialidadDto } from './dto/create-especialidad.dto';

@Injectable()
export class EspecialidadesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.db.especialidad.findMany({
      where: { activo: true },
      orderBy: { nombre_especialidad: 'asc' },
    });
  }

  async create(dto: CreateEspecialidadDto) {
    try {
      return await this.prisma.db.especialidad.create({
        data: {
          nombre_especialidad: dto.nombre_especialidad,
          descripcion: dto.descripcion,
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new BadRequestException(
          `La especialidad "${dto.nombre_especialidad}" ya existe`,
        );
      }
      throw error;
    }
  }
}
