import { Test, TestingModule } from '@nestjs/testing';
import {
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

jest.mock('bcrypt');

const mockPrisma = {
  db: {
    usuario: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    rol: {
      upsert: jest.fn(),
    },
  },
};

const mockJwt = {
  sign: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    process.env.JWT_SECRET = 'test-secret';
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });

  describe('validateUser', () => {
    it('email inexistente → lanza UnauthorizedException', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);

      await expect(
        service.validateUser('noexiste@test.com', 'password'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('password incorrecta → lanza UnauthorizedException', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 1,
        email: 'test@test.com',
        password_hash: '$2b$10$hash',
        activo: true,
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.validateUser('test@test.com', 'wrong'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('usuario desactivado → lanza UnauthorizedException', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 1,
        email: 'test@test.com',
        password_hash: '$2b$10$hash',
        activo: false,
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(
        service.validateUser('test@test.com', 'password'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('credenciales válidas → devuelve usuario sin password_hash', async () => {
      const mockUser = {
        id_usuario: 1,
        nombre: 'Test',
        apellido: 'User',
        email: 'test@test.com',
        password_hash: '$2b$10$hash',
        activo: true,
        id_rol: 1,
      };
      mockPrisma.db.usuario.findUnique.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('test@test.com', 'password');

      expect(result).not.toHaveProperty('password_hash');
      expect(result.email).toBe('test@test.com');
    });
  });

  describe('registerUser', () => {
    const dto = {
      nombre: 'Test',
      apellido: 'User',
      email: 'test@test.com',
      password: 'Test1234!Test',
    };

    it('registro exitoso → devuelve access_token y user', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.upsert.mockResolvedValue({
        id_rol: 1,
        nombre_rol: 'USUARIO',
      });
      mockPrisma.db.usuario.create.mockResolvedValue({
        id_usuario: 1,
        nombre: dto.nombre,
        apellido: dto.apellido,
        email: dto.email,
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        id_rol: 1,
        rol: { nombre_rol: 'USUARIO' },
      });
      mockJwt.sign.mockReturnValue('jwt-token');

      const result = await service.registerUser(dto);

      expect(result.access_token).toBe('jwt-token');
      expect(result.user.email).toBe(dto.email);
      expect(result.user.role).toBe('USUARIO');
    });

    it('email duplicado (P2002) → lanza BadRequestException', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockPrisma.db.rol.upsert.mockResolvedValue({
        id_rol: 1,
        nombre_rol: 'USUARIO',
      });
      mockPrisma.db.usuario.create.mockRejectedValue({ code: 'P2002' });

      await expect(service.registerUser(dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('JWT_SECRET no configurado → lanza InternalServerErrorException', async () => {
      delete process.env.JWT_SECRET;

      await expect(service.registerUser(dto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('login', () => {
    it('login exitoso → devuelve access_token y user', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 1,
        nombre: 'Test',
        apellido: 'User',
        email: 'test@test.com',
        password_hash: '$2b$10$hash',
        activo: true,
        id_rol: 1,
        rol: { nombre_rol: 'USUARIO' },
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwt.sign.mockReturnValue('jwt-token');

      const result = await service.login({
        email: 'test@test.com',
        password: 'password',
      });

      expect(result.access_token).toBe('jwt-token');
      expect(result.user.email).toBe('test@test.com');
    });
  });
});
