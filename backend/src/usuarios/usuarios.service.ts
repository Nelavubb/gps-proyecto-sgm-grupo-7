import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import type { UsuarioResponse } from './entities/usuario.entity';
import { UuidResolverHelper } from '../common/helpers/uuid-resolver.helper';

export interface AuthenticatedUser {
  userId: number;
  email: string;
  rol: number;
  rol_nombre: string;
}

export interface FindAllFilters {
  activo?: boolean;
  id_rol?: number;
  q?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uuidResolver: UuidResolverHelper,
  ) {}

  // ── CREATE ─────────────────────────────────────────────────
  async create(
    caller: AuthenticatedUser,
    dto: CreateUsuarioDto,
  ): Promise<UsuarioResponse> {
    // Gate 1: ADMIN no puede asignar rol SUPERADMIN
    const targetRol = await this.prisma.db.rol.findUnique({
      where: { id_rol: dto.id_rol },
    });
    if (!targetRol) {
      throw new BadRequestException('Rol no válido');
    }
    if (
      caller.rol_nombre === 'ADMIN' &&
      targetRol.nombre_rol === 'SUPERADMIN'
    ) {
      throw new ForbiddenException(
        'Un ADMIN no puede crear ni asignar el rol SUPERADMIN',
      );
    }

    // Gate 2: email único
    const existing = await this.prisma.db.usuario.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new BadRequestException('El correo ya está registrado');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Resolver especialidades (upsert por nombre normalizado)
    const especialidadIds = dto.especialidades
      ? await this.resolveEspecialidadIds(dto.especialidades)
      : [];

    try {
      const user = await this.prisma.db.usuario.create({
        data: {
          nombre: dto.nombre,
          apellido: dto.apellido,
          email: dto.email,
          password_hash: hashedPassword,
          telefono: dto.telefono,
          id_rol: dto.id_rol,
          especialidades: {
            create: especialidadIds.map((id_especialidad) => ({
              id_especialidad,
            })),
          },
        },
        include: {
          rol: { select: { id_rol: true, nombre_rol: true } },
          especialidades: {
            include: { especialidad: true },
          },
        },
      });

      return this.toResponse(user);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new BadRequestException('El correo ya está registrado');
      }
      throw error;
    }
  }

  // ── FIND ALL ───────────────────────────────────────────────
  async findAll(
    caller: AuthenticatedUser,
    filters: FindAllFilters,
  ): Promise<{
    data: UsuarioResponse[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = Math.min(
      filters.limit && filters.limit > 0 ? filters.limit : 20,
      100,
    );
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (filters.activo !== undefined) {
      where.activo = filters.activo;
    }
    if (filters.id_rol !== undefined) {
      where.id_rol = filters.id_rol;
    }
    if (filters.q) {
      const q = filters.q.trim();
      where.OR = [
        { nombre: { contains: q, mode: 'insensitive' } },
        { apellido: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    // ADMIN no ve SUPERADMINs
    if (caller.rol_nombre === 'ADMIN') {
      const superadminRol = await this.prisma.db.rol.findUnique({
        where: { nombre_rol: 'SUPERADMIN' },
      });
      if (superadminRol) {
        where.id_rol = { not: superadminRol.id_rol };
        if (filters.id_rol !== undefined) {
          where.id_rol = { not: superadminRol.id_rol, equals: filters.id_rol };
        }
      }
    }

    const [total, data] = await Promise.all([
      this.prisma.db.usuario.count({ where }),
      this.prisma.db.usuario.findMany({
        where,
        include: {
          rol: { select: { id_rol: true, nombre_rol: true } },
          especialidades: { include: { especialidad: true } },
        },
        orderBy: { id_usuario: 'asc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      data: data.map((u) => this.toResponse(u)),
      total,
      page,
      limit,
    };
  }

  // ── FIND ONE ───────────────────────────────────────────────
  async findOne(uuid: string): Promise<UsuarioResponse> {
    const id = await this.uuidResolver.resolveUsuario(uuid);
    const user = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: id },
      include: {
        rol: { select: { id_rol: true, nombre_rol: true } },
        especialidades: { include: { especialidad: true } },
      },
    });
    if (!user) {
      throw new NotFoundException(`Usuario con UUID ${uuid} no encontrado`);
    }
    return this.toResponse(user);
  }

  // ── UPDATE ─────────────────────────────────────────────────
  async update(
    caller: AuthenticatedUser,
    uuid: string,
    dto: UpdateUsuarioDto,
  ): Promise<UsuarioResponse> {
    const id = await this.uuidResolver.resolveUsuario(uuid);
    const target = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: id },
      include: { rol: true },
    });
    if (!target) {
      throw new NotFoundException(`Usuario con UUID ${uuid} no encontrado`);
    }

    // Gate de jerarquía
    this.assertCanManage(caller, target.rol.nombre_rol);

    // Si cambia id_rol, validar
    let newRolId: number | undefined;
    if (dto.id_rol !== undefined && dto.id_rol !== target.id_rol) {
      const newRol = await this.prisma.db.rol.findUnique({
        where: { id_rol: dto.id_rol },
      });
      if (!newRol) {
        throw new BadRequestException('Rol no válido');
      }
      if (caller.rol_nombre === 'ADMIN' && newRol.nombre_rol === 'SUPERADMIN') {
        throw new ForbiddenException(
          'Un ADMIN no puede asignar el rol SUPERADMIN',
        );
      }
      newRolId = dto.id_rol;
    }

    // Si cambia email, validar unicidad
    if (dto.email && dto.email !== target.email) {
      const existing = await this.prisma.db.usuario.findUnique({
        where: { email: dto.email },
      });
      if (existing) {
        throw new BadRequestException('El correo ya está registrado');
      }
    }

    // Hash password si viene
    const data: Record<string, unknown> = {};
    if (dto.nombre !== undefined) data.nombre = dto.nombre;
    if (dto.apellido !== undefined) data.apellido = dto.apellido;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.telefono !== undefined) data.telefono = dto.telefono;
    if (newRolId !== undefined) data.id_rol = newRolId;
    if (dto.password) {
      data.password_hash = await bcrypt.hash(dto.password, 10);
    }

    // Reemplazo completo de especialidades si vienen
    if (dto.especialidades !== undefined) {
      const newIds = await this.resolveEspecialidadIds(dto.especialidades);
      await this.prisma.db.usuarioEspecialidad.deleteMany({
        where: { id_usuario: id },
      });
      if (newIds.length > 0) {
        await this.prisma.db.usuarioEspecialidad.createMany({
          data: newIds.map((id_especialidad) => ({
            id_usuario: id,
            id_especialidad,
          })),
        });
      }
    }

    const updated = await this.prisma.db.usuario.update({
      where: { id_usuario: id },
      data,
      include: {
        rol: { select: { id_rol: true, nombre_rol: true } },
        especialidades: { include: { especialidad: true } },
      },
    });

    return this.toResponse(updated);
  }

  // ── TOGGLE ACTIVO ──────────────────────────────────────────
  async toggleActivo(
    caller: AuthenticatedUser,
    uuid: string,
    activo: boolean,
  ): Promise<UsuarioResponse> {
    const id = await this.uuidResolver.resolveUsuario(uuid);
    const target = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: id },
      include: { rol: true },
    });
    if (!target) {
      throw new NotFoundException(`Usuario con UUID ${uuid} no encontrado`);
    }

    if (id === caller.userId) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta');
    }

    this.assertCanManage(caller, target.rol.nombre_rol);

    const updated = await this.prisma.db.usuario.update({
      where: { id_usuario: id },
      data: { activo },
      include: {
        rol: { select: { id_rol: true, nombre_rol: true } },
        especialidades: { include: { especialidad: true } },
      },
    });

    return this.toResponse(updated);
  }

  // ── HELPERS ────────────────────────────────────────────────
  private assertCanManage(
    caller: AuthenticatedUser,
    targetRolNombre: string,
  ): void {
    if (caller.rol_nombre === 'SUPERADMIN') return;
    if (caller.rol_nombre === 'ADMIN') {
      if (targetRolNombre === 'SUPERADMIN' || targetRolNombre === 'ADMIN') {
        throw new ForbiddenException(
          'Un ADMIN no puede administrar a usuarios con rol ADMIN o SUPERADMIN',
        );
      }
      return;
    }
    throw new ForbiddenException('Acceso denegado');
  }

  private async resolveEspecialidadIds(nombres: string[]): Promise<number[]> {
    const normalizados = nombres
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean);
    const unique = [...new Set(normalizados)];
    const ids: number[] = [];
    for (const nombre of unique) {
      const esp = await this.prisma.db.especialidad.upsert({
        where: { nombre_especialidad: nombre },
        update: {},
        create: { nombre_especialidad: nombre, activo: true },
      });
      ids.push(esp.id_especialidad);
    }
    return ids;
  }

  private toResponse(user: {
    uuid_usuario: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string | null;
    activo: boolean;
    fecha_registro: Date;
    fecha_actualizacion: Date;
    rol: { id_rol: number; nombre_rol: string };
    especialidades: {
      especialidad: { uuid_especialidad: string; nombre_especialidad: string };
    }[];
  }): UsuarioResponse {
    return {
      uuid: user.uuid_usuario,
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      telefono: user.telefono,
      activo: user.activo,
      fecha_registro: user.fecha_registro,
      fecha_actualizacion: user.fecha_actualizacion,
      rol: {
        id_rol: user.rol.id_rol,
        nombre_rol: user.rol.nombre_rol,
      },
      especialidades: user.especialidades.map((ue) => ({
        uuid: ue.especialidad.uuid_especialidad,
        nombre: ue.especialidad.nombre_especialidad,
      })),
    };
  }
}
