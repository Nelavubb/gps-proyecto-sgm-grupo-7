import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { MailService } from '../mail/mail.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto';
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
  id_categoria?: number;
  q?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uuidResolver: UuidResolverHelper,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  private generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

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

    // Resolver categorías (upsert por nombre normalizado)
    const categoriaIds = dto.categorias
      ? await this.resolveCategoriaIds(dto.categorias)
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
          email_verificado: true,
          categorias_usuario: {
            create: categoriaIds.map((id_categoria) => ({
              id_categoria,
            })),
          },
        },
        include: {
          rol: { select: { id_rol: true, nombre_rol: true } },
          categorias_usuario: {
            include: { categoria: true },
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
    if (filters.id_categoria !== undefined) {
      where.categorias_usuario = {
        some: { id_categoria: filters.id_categoria },
      };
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
          categorias_usuario: { include: { categoria: true } },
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
        categorias_usuario: { include: { categoria: true } },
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

    // Reemplazo completo de categorías si vienen
    if (dto.categorias !== undefined) {
      const newIds = await this.resolveCategoriaIds(dto.categorias);
      await this.updateUserCategories(id, newIds);
    }

    const updated = await this.prisma.db.usuario.update({
      where: { id_usuario: id },
      data,
      include: {
        rol: { select: { id_rol: true, nombre_rol: true } },
        categorias_usuario: { include: { categoria: true } },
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
        categorias_usuario: { include: { categoria: true } },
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

  private async resolveCategoriaIds(nombres: string[]): Promise<number[]> {
    const normalizados = nombres
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean);
    const unique = [...new Set(normalizados)];
    const ids: number[] = [];
    for (const nombre of unique) {
      const cat = await this.prisma.db.categoria.upsert({
        where: { nombre_categoria: nombre },
        update: {},
        create: { nombre_categoria: nombre, activo: true },
      });
      ids.push(cat.id_categoria);
    }
    return ids;
  }

  private async updateUserCategories(
    id: number,
    newIds: number[],
  ): Promise<void> {
    await this.prisma.db.categoriasUsuario.deleteMany({
      where: { id_usuario: id },
    });
    if (newIds.length > 0) {
      await this.prisma.db.categoriasUsuario.createMany({
        data: newIds.map((id_categoria) => ({
          id_usuario: id,
          id_categoria,
        })),
      });
    }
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
    categorias_usuario: {
      categoria: { id_categoria: number; nombre_categoria: string };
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
      categorias: user.categorias_usuario.map((uc) => ({
        id: uc.categoria.id_categoria,
        nombre: uc.categoria.nombre_categoria,
      })),
    };
  }

  // --- Endpoints for current user (me) ---

  async updateMe(userId: number, updateMeDto: UpdateMeDto) {
    const user = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const { email, nombre, apellido, telefono } = updateMeDto;

    const dataToUpdate: {
      nombre?: string;
      apellido?: string;
      telefono?: string | null;
      email_pendiente?: string | null;
      codigo_verificacion?: string | null;
      codigo_verificacion_expira?: Date | null;
    } = {};
    if (nombre !== undefined) dataToUpdate.nombre = nombre;
    if (apellido !== undefined) dataToUpdate.apellido = apellido;
    if (telefono !== undefined) dataToUpdate.telefono = telefono;

    let requiresVerification = false;

    if (email && email !== user.email) {
      // Check if email is already taken by another user
      const existingEmail = await this.prisma.db.usuario.findUnique({
        where: { email },
      });
      if (existingEmail) {
        throw new BadRequestException('El correo ya está en uso');
      }

      const codigo = this.generateVerificationCode();
      const expiracion = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

      dataToUpdate.email_pendiente = email;
      dataToUpdate.codigo_verificacion = codigo;
      dataToUpdate.codigo_verificacion_expira = expiracion;

      // Send email
      await this.mailService.sendVerificationCode(email, user.nombre, codigo);
      requiresVerification = true;
    }

    const updatedUser = await this.prisma.db.usuario.update({
      where: { id_usuario: userId },
      data: dataToUpdate,
    });

    return {
      message: requiresVerification
        ? 'Se ha enviado un código de verificación a tu nuevo correo. Introdúcelo para confirmar el cambio.'
        : 'Perfil actualizado exitosamente',
      requiresVerification,
      user: {
        nombre: updatedUser.nombre,
        apellido: updatedUser.apellido,
        telefono: updatedUser.telefono,
      },
    };
  }

  async verifyEmailChange(userId: number, verifyDto: VerifyEmailChangeDto) {
    const user = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
      include: {
        rol: { select: { nombre_rol: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!user.email_pendiente) {
      throw new BadRequestException(
        'No hay ningún cambio de correo pendiente.',
      );
    }

    if (!user.codigo_verificacion || !user.codigo_verificacion_expira) {
      throw new BadRequestException('No hay un código de verificación activo.');
    }

    if (new Date() > user.codigo_verificacion_expira) {
      throw new BadRequestException(
        'El código de verificación ha expirado. Solicita un nuevo código.',
      );
    }

    if (user.codigo_verificacion !== verifyDto.codigo) {
      throw new BadRequestException('El código de verificación es incorrecto.');
    }

    // Verify success: update email
    const updatedUser = await this.prisma.db.usuario.update({
      where: { id_usuario: userId },
      data: {
        email: user.email_pendiente,
        email_pendiente: null,
        codigo_verificacion: null,
        codigo_verificacion_expira: null,
      },
      include: {
        rol: { select: { nombre_rol: true } },
      },
    });

    const payload = {
      sub: updatedUser.id_usuario,
      email: updatedUser.email,
      rol: updatedUser.id_rol,
      rol_nombre: updatedUser.rol.nombre_rol,
    };

    return {
      message: 'Correo actualizado y verificado exitosamente.',
      access_token: this.jwtService.sign(payload),
      user: {
        id: updatedUser.id_usuario,
        nombre: updatedUser.nombre,
        apellido: updatedUser.apellido,
        email: updatedUser.email,
        telefono: updatedUser.telefono,
        activo: updatedUser.activo,
        fecha_registro: updatedUser.fecha_registro,
        role: updatedUser.rol.nombre_rol,
      },
    };
  }
}
