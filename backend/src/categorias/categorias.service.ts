import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return await this.prisma.db.categoria.findMany({
      where: { activo: true },
      orderBy: { nombre_categoria: 'asc' },
    });
  }

  async create(dto: CreateCategoriaDto) {
    try {
      return await this.prisma.db.categoria.create({
        data: {
          nombre_categoria: dto.nombre_categoria,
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
          `La categoría "${dto.nombre_categoria}" ya existe`,
        );
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoriaDto) {
    try {
      return await this.prisma.db.categoria.update({
        where: { id_categoria: id },
        data: {
          ...(dto.nombre_categoria !== undefined && {
            nombre_categoria: dto.nombre_categoria,
          }),
          ...(dto.descripcion !== undefined && {
            descripcion: dto.descripcion,
          }),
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
          `La categoría "${dto.nombre_categoria}" ya existe`,
        );
      }
      throw error;
    }
  }
}
