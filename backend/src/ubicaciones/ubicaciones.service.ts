import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUbicacionDto } from './dto/create-ubicacion.dto';
import { UpdateUbicacionDto } from './dto/update-ubicacion.dto';

@Injectable()
export class UbicacionesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return await this.prisma.db.ubicacion.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async create(dto: CreateUbicacionDto) {
    try {
      return await this.prisma.db.ubicacion.create({
        data: { nombre: dto.nombre },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new BadRequestException(`La ubicación "${dto.nombre}" ya existe`);
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateUbicacionDto) {
    try {
      return await this.prisma.db.ubicacion.update({
        where: { id_ubicacion: id },
        data: { nombre: dto.nombre },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new BadRequestException(`La ubicación "${dto.nombre}" ya existe`);
      }
      throw error;
    }
  }
}
