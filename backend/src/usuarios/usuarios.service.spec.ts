/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsuariosService, type AuthenticatedUser } from './usuarios.service';
import { PrismaService } from '../prisma/prisma.service';
import { UuidResolverHelper } from '../common/helpers/uuid-resolver.helper';

jest.mock('bcrypt');

const mockPrisma: {
  db: {
    usuario: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
    rol: { findUnique: jest.Mock };
    categoria: { upsert: jest.Mock };
    categoriasUsuario: { deleteMany: jest.Mock; createMany: jest.Mock };
  };
} = {
  db: {
    usuario: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    rol: { findUnique: jest.fn() },
    categoria: { upsert: jest.fn() },
    categoriasUsuario: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
  },
};

const mockUuidResolver: { resolveUsuario: jest.Mock } = {
  resolveUsuario: jest.fn(),
};

const adminCaller: AuthenticatedUser = {
  userId: 1,
  email: 'admin@sgm.corp',
  rol: 2,
  rol_nombre: 'ADMIN',
};

const superadminCaller: AuthenticatedUser = {
  userId: 99,
  email: 'super@sgm.corp',
  rol: 1,
  rol_nombre: 'SUPERADMIN',
};

describe('UsuariosService', () => {
  let service: UsuariosService;

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: UuidResolverHelper, useValue: mockUuidResolver },
      ],
    }).compile();

    service = module.get<UsuariosService>(UsuariosService);
  });

  // ─────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────
  describe('create', () => {
    const dto = {
      nombre: 'Juan',
      apellido: 'Pérez',
      email: 'juan@test.com',
      password: 'Pass1234!Pass',
      telefono: '+591 70000000',
      id_rol: 3,
      categorias: ['Eléctrica', 'Redes'],
    };

    it('happy path → hashea password, crea usuario con categorías', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      mockPrisma.db.categoria.upsert
        .mockResolvedValueOnce({ id_categoria: 10 })
        .mockResolvedValueOnce({ id_categoria: 11 });
      mockPrisma.db.usuario.create.mockResolvedValue({
        uuid_usuario: 'uuid-1',
        nombre: 'Juan',
        apellido: 'Pérez',
        email: 'juan@test.com',
        telefono: '+591 70000000',
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [
          {
            categoria: {
              id_categoria: 1,
              nombre_categoria: 'eléctrica',
            },
          },
          {
            categoria: {
              id_categoria: 2,
              nombre_categoria: 'redes',
            },
          },
        ],
      });

      const result = await service.create(superadminCaller, dto);

      expect(bcrypt.hash).toHaveBeenCalledWith('Pass1234!Pass', 10);
      expect(mockPrisma.db.usuario.create).toHaveBeenCalled();
      expect(result.uuid).toBe('uuid-1');
      expect(result.categorias).toHaveLength(2);
      expect(result.categorias[0].nombre).toBe('eléctrica');
    });

    it('email duplicado → BadRequestException', async () => {
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 99,
        email: 'juan@test.com',
      });

      await expect(service.create(superadminCaller, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rol inválido (no existe en BD) → BadRequestException', async () => {
      mockPrisma.db.rol.findUnique.mockResolvedValue(null);

      await expect(service.create(superadminCaller, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('ADMIN intenta asignar SUPERADMIN → ForbiddenException', async () => {
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 1,
        nombre_rol: 'SUPERADMIN',
      });

      await expect(
        service.create(adminCaller, { ...dto, id_rol: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('P2002 en create → BadRequestException', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      mockPrisma.db.categoria.upsert.mockResolvedValue({
        id_categoria: 10,
      });
      mockPrisma.db.usuario.create.mockRejectedValue({ code: 'P2002' });

      await expect(service.create(superadminCaller, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('sin categorías → crea usuario con lista vacía', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      mockPrisma.db.usuario.create.mockResolvedValue({
        uuid_usuario: 'uuid-2',
        nombre: 'Juan',
        apellido: 'Pérez',
        email: 'juan@test.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      const result = await service.create(superadminCaller, {
        ...dto,
        categorias: undefined,
      });

      expect(result.categorias).toHaveLength(0);
    });
  });

  // ─────────────────────────────────────────────────────────
  // FIND ALL
  // ─────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('ADMIN caller → excluye SUPERADMINs del resultado', async () => {
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 1,
        nombre_rol: 'SUPERADMIN',
      });
      mockPrisma.db.usuario.count.mockResolvedValue(1);
      mockPrisma.db.usuario.findMany.mockResolvedValue([
        {
          uuid_usuario: 'uuid-1',
          nombre: 'A',
          apellido: 'B',
          email: 'a@b.com',
          telefono: null,
          activo: true,
          fecha_registro: new Date(),
          fecha_actualizacion: new Date(),
          rol: { id_rol: 3, nombre_rol: 'TECNICO' },
          categorias_usuario: [],
        },
      ]);

      const result = await service.findAll(adminCaller, {});

      expect(mockPrisma.db.usuario.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id_rol: { not: 1 },
          }),
        }),
      );
      expect(result.data).toHaveLength(1);
    });

    it('SUPERADMIN caller → NO excluye SUPERADMINs', async () => {
      mockPrisma.db.usuario.count.mockResolvedValue(0);
      mockPrisma.db.usuario.findMany.mockResolvedValue([]);

      await service.findAll(superadminCaller, {});

      expect(mockPrisma.db.usuario.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({
            id_rol: expect.anything(),
          }),
        }),
      );
    });

    it('paginación: page=2, limit=10 → skip=10, take=10', async () => {
      mockPrisma.db.usuario.count.mockResolvedValue(0);
      mockPrisma.db.usuario.findMany.mockResolvedValue([]);

      await service.findAll(superadminCaller, { page: 2, limit: 10 });

      expect(mockPrisma.db.usuario.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
    });
  });

  // ─────────────────────────────────────────────────────────
  // FIND ONE
  // ─────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('UUID inexistente → NotFoundException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(999);
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);

      await expect(service.findOne('uuid-x')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('happy path → devuelve usuario', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(7);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        uuid_usuario: 'uuid-7',
        nombre: 'Ana',
        apellido: 'Torres',
        email: 'ana@test.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 2, nombre_rol: 'ADMIN' },
        categorias_usuario: [],
      });

      const result = await service.findOne('uuid-7');

      expect(result.email).toBe('ana@test.com');
      expect(result.rol.nombre_rol).toBe('ADMIN');
    });
  });

  // ─────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────
  describe('update', () => {
    const baseTarget = {
      id_usuario: 10,
      uuid_usuario: 'uuid-10',
      email: 'target@test.com',
      id_rol: 3,
      rol: { nombre_rol: 'TECNICO' },
    };

    it('ADMIN edita a TECNICO → OK', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique
        .mockResolvedValueOnce(baseTarget)
        .mockResolvedValueOnce(null);
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'Nuevo',
        apellido: 'Pérez',
        email: 'target@test.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      const result = await service.update(adminCaller, 'uuid-10', {
        nombre: 'Nuevo',
      });

      expect(result.nombre).toBe('Nuevo');
    });

    it('ADMIN edita a otro ADMIN → ForbiddenException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        ...baseTarget,
        id_rol: 2,
        rol: { nombre_rol: 'ADMIN' },
      });

      await expect(
        service.update(adminCaller, 'uuid-10', { nombre: 'X' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('ADMIN edita a SUPERADMIN → ForbiddenException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        ...baseTarget,
        id_rol: 1,
        rol: { nombre_rol: 'SUPERADMIN' },
      });

      await expect(
        service.update(adminCaller, 'uuid-10', { nombre: 'X' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('SUPERADMIN edita a SUPERADMIN → OK', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique
        .mockResolvedValueOnce({
          ...baseTarget,
          id_rol: 1,
          rol: { nombre_rol: 'SUPERADMIN' },
        })
        .mockResolvedValueOnce(null);
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'X',
        apellido: 'Y',
        email: 'z@z.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 1, nombre_rol: 'SUPERADMIN' },
        categorias_usuario: [],
      });

      const result = await service.update(superadminCaller, 'uuid-10', {
        nombre: 'X',
      });

      expect(result.rol.nombre_rol).toBe('SUPERADMIN');
    });

    it('cambia id_rol a SUPERADMIN con caller ADMIN → ForbiddenException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue(baseTarget);
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 1,
        nombre_rol: 'SUPERADMIN',
      });

      await expect(
        service.update(adminCaller, 'uuid-10', { id_rol: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('cambia email a uno ya registrado → BadRequestException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique
        .mockResolvedValueOnce(baseTarget)
        .mockResolvedValueOnce({ id_usuario: 999, email: 'otro@test.com' });

      await expect(
        service.update(superadminCaller, 'uuid-10', {
          email: 'otro@test.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('cambia password → re-hashea', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue(baseTarget);
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$new-hash');
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      await service.update(superadminCaller, 'uuid-10', {
        password: 'NewPass1234!New',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('NewPass1234!New', 10);
      expect(mockPrisma.db.usuario.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            password_hash: '$2b$10$new-hash',
          }),
        }),
      );
    });

    it('reemplaza categorías completamente', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue(baseTarget);
      mockPrisma.db.categoria.upsert
        .mockResolvedValueOnce({ id_categoria: 20 })
        .mockResolvedValueOnce({ id_categoria: 21 });
      mockPrisma.db.categoriasUsuario.deleteMany.mockResolvedValue({
        count: 3,
      });
      mockPrisma.db.categoriasUsuario.createMany.mockResolvedValue({
        count: 2,
      });
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      await service.update(superadminCaller, 'uuid-10', {
        categorias: ['nueva1', 'nueva2'],
      });

      expect(mockPrisma.db.categoriasUsuario.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id_usuario: 10 } }),
      );
      expect(mockPrisma.db.categoriasUsuario.createMany).toHaveBeenCalled();
    });

    it('categorías vacío → deja al usuario sin categorías', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue(baseTarget);
      mockPrisma.db.categoriasUsuario.deleteMany.mockResolvedValue({
        count: 2,
      });
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      await service.update(superadminCaller, 'uuid-10', {
        categorias: [],
      });

      expect(mockPrisma.db.categoriasUsuario.deleteMany).toHaveBeenCalled();
      expect(mockPrisma.db.categoriasUsuario.createMany).not.toHaveBeenCalled();
    });
  });

  // ─────────────────────────────────────────────────────────
  // TOGGLE ACTIVO
  // ─────────────────────────────────────────────────────────
  describe('toggleActivo', () => {
    it('intenta desactivarse a sí mismo → BadRequestException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(1);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 1,
        uuid_usuario: 'uuid-1',
        email: 'admin@sgm.corp',
        id_rol: 2,
        rol: { nombre_rol: 'ADMIN' },
      });

      await expect(
        service.toggleActivo(adminCaller, 'uuid-1', false),
      ).rejects.toThrow(BadRequestException);
    });

    it('ADMIN desactiva a TECNICO → OK', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 10,
        uuid_usuario: 'uuid-10',
        email: 'tecnico@sgm.corp',
        id_rol: 3,
        rol: { nombre_rol: 'TECNICO' },
      });
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        telefono: null,
        activo: false,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      const result = await service.toggleActivo(adminCaller, 'uuid-10', false);

      expect(result.activo).toBe(false);
    });

    it('ADMIN intenta desactivar a otro ADMIN → ForbiddenException', async () => {
      mockUuidResolver.resolveUsuario.mockResolvedValue(10);
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 10,
        uuid_usuario: 'uuid-10',
        email: 'otroadmin@sgm.corp',
        id_rol: 2,
        rol: { nombre_rol: 'ADMIN' },
      });

      await expect(
        service.toggleActivo(adminCaller, 'uuid-10', false),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ─────────────────────────────────────────────────────────
  // UPSERT DE CATEGORÍAS (via create)
  // ─────────────────────────────────────────────────────────
  describe('resolveCategoriaIds (via create)', () => {
    it('dedup de duplicados y case-insensitive', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      mockPrisma.db.categoria.upsert
        .mockResolvedValueOnce({ id_categoria: 30 })
        .mockResolvedValueOnce({ id_categoria: 31 });
      mockPrisma.db.usuario.create.mockResolvedValue({
        uuid_usuario: 'uuid-x',
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        categorias_usuario: [],
      });

      await service.create(superadminCaller, {
        nombre: 'A',
        apellido: 'B',
        email: 'a@a.com',
        password: 'Pass1234!Pass',
        id_rol: 3,
        categorias: ['Eléctrica', 'ELÉCTRICA', 'eléctrica', 'Redes'],
      });

      expect(mockPrisma.db.categoria.upsert).toHaveBeenCalledTimes(2);
      expect(mockPrisma.db.categoria.upsert).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: { nombre_categoria: 'eléctrica' },
        }),
      );
      expect(mockPrisma.db.categoria.upsert).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: { nombre_categoria: 'redes' },
        }),
      );
    });
  });
});
