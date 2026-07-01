/* eslint-disable @typescript-eslint/no-unsafe-assignment,
                  @typescript-eslint/no-unsafe-member-access,
                  @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as cookieParser from 'cookie-parser';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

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
    especialidad: {
      findMany: jest.Mock;
      create: jest.Mock;
      upsert: jest.Mock;
    };
    usuarioEspecialidad: {
      deleteMany: jest.Mock;
      createMany: jest.Mock;
    };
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
    especialidad: {
      findMany: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
    },
    usuarioEspecialidad: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
  },
};

const mockJwt: {
  sign: jest.Mock;
  verify: jest.Mock;
} = {
  sign: jest.fn().mockReturnValue('jwt-mock-token'),
  verify: jest.fn(),
};

const adminToken = 'jwt-admin';
const superadminToken = 'jwt-superadmin';
const tecnicoToken = 'jwt-tecnico';

describe('CRUD Usuarios (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideProvider(JwtService)
      .useValue(mockJwt)
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    mockJwt.verify.mockImplementation((token: string) => {
      if (token === adminToken) {
        return { sub: 1, email: 'admin@sgm.corp', rol: 2, rol_nombre: 'ADMIN' };
      }
      if (token === superadminToken) {
        return {
          sub: 99,
          email: 'super@sgm.corp',
          rol: 1,
          rol_nombre: 'SUPERADMIN',
        };
      }
      if (token === tecnicoToken) {
        return {
          sub: 5,
          email: 'tecnico@sgm.corp',
          rol: 3,
          rol_nombre: 'TECNICO',
        };
      }
      throw new Error('invalid token');
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockJwt.sign.mockReturnValue('jwt-mock-token');
  });

  describe('POST /api/usuarios', () => {
    const baseDto = {
      nombre: 'Juan',
      apellido: 'Pérez',
      email: 'juan@test.com',
      password: 'Pass1234!Pass',
      id_rol: 3,
    };

    it('sin token → 401', async () => {
      await request(app.getHttpServer())
        .post('/api/usuarios')
        .send(baseDto)
        .expect(401);
    });

    it('con token TECNICO → 403', async () => {
      await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Cookie', `token=${tecnicoToken}`)
        .send(baseDto)
        .expect(403);
    });

    it('con token ADMIN + rol TECNICO → 201', async () => {
      mockPrisma.db.rol.findUnique.mockResolvedValue({
        id_rol: 3,
        nombre_rol: 'TECNICO',
      });
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      mockPrisma.db.especialidad.upsert.mockResolvedValue({
        id_especialidad: 10,
      });
      mockPrisma.db.usuario.create.mockResolvedValue({
        uuid_usuario: 'uuid-juan',
        nombre: 'Juan',
        apellido: 'Pérez',
        email: 'juan@test.com',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        especialidades: [],
      });

      const res = await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Cookie', `token=${adminToken}`)
        .send({ ...baseDto, especialidades: ['Eléctrica'] })
        .expect(201);

      expect(res.body).toHaveProperty('uuid', 'uuid-juan');
      expect(res.body).not.toHaveProperty('password_hash');
      expect(res.body.especialidades).toHaveLength(1);
    });

    it('con token ADMIN + rol SUPERADMIN → 403', async () => {
      await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Cookie', `token=${adminToken}`)
        .send({ ...baseDto, id_rol: 1 })
        .expect(403);
    });

    it('password débil → 400 (validation)', async () => {
      await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Cookie', `token=${adminToken}`)
        .send({ ...baseDto, password: 'corta' })
        .expect(400);
    });

    it('email inválido → 400 (validation)', async () => {
      await request(app.getHttpServer())
        .post('/api/usuarios')
        .set('Cookie', `token=${adminToken}`)
        .send({ ...baseDto, email: 'no-es-email' })
        .expect(400);
    });
  });

  describe('GET /api/usuarios', () => {
    it('con token ADMIN → 200 y excluye SUPERADMINs', async () => {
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
          especialidades: [],
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/usuarios')
        .set('Cookie', `token=${adminToken}`)
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(mockPrisma.db.usuario.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id_rol: { not: 1 } }),
        }),
      );
    });

    it('con token TECNICO → 403', async () => {
      await request(app.getHttpServer())
        .get('/api/usuarios')
        .set('Cookie', `token=${tecnicoToken}`)
        .expect(403);
    });
  });

  describe('GET /api/usuarios/:uuid', () => {
    it('UUID inexistente → 404', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue(null);
      await request(app.getHttpServer())
        .get('/api/usuarios/uuid-inexistente')
        .set('Cookie', `token=${adminToken}`)
        .expect(404);
    });
  });

  describe('PATCH /api/usuarios/:uuid', () => {
    it('ADMIN edita a TECNICO + cambia especialidades → 200', async () => {
      mockPrisma.db.usuario.findUnique
        .mockResolvedValueOnce({
          id_usuario: 10,
          uuid_usuario: 'uuid-10',
          email: 'tecnico@sgm.corp',
          id_rol: 3,
          rol: { nombre_rol: 'TECNICO' },
        })
        .mockResolvedValueOnce(null);
      mockPrisma.db.especialidad.upsert.mockResolvedValue({
        id_especialidad: 20,
      });
      mockPrisma.db.usuarioEspecialidad.deleteMany.mockResolvedValue({
        count: 1,
      });
      mockPrisma.db.usuarioEspecialidad.createMany.mockResolvedValue({
        count: 1,
      });
      mockPrisma.db.usuario.update.mockResolvedValue({
        uuid_usuario: 'uuid-10',
        nombre: 'Nuevo Nombre',
        apellido: 'Pérez',
        email: 'tecnico@sgm.corp',
        telefono: null,
        activo: true,
        fecha_registro: new Date(),
        fecha_actualizacion: new Date(),
        rol: { id_rol: 3, nombre_rol: 'TECNICO' },
        especialidades: [],
      });

      const res = await request(app.getHttpServer())
        .patch('/api/usuarios/uuid-10')
        .set('Cookie', `token=${adminToken}`)
        .send({ nombre: 'Nuevo Nombre', especialidades: ['Redes'] })
        .expect(200);

      expect(res.body.nombre).toBe('Nuevo Nombre');
    });
  });

  describe('PATCH /api/usuarios/:uuid/activo', () => {
    it('ADMIN intenta desactivarse a sí mismo → 400', async () => {
      mockPrisma.db.usuario.findUnique.mockResolvedValue({
        id_usuario: 1,
        uuid_usuario: 'uuid-admin',
        email: 'admin@sgm.corp',
        id_rol: 2,
        rol: { nombre_rol: 'ADMIN' },
      });

      await request(app.getHttpServer())
        .patch('/api/usuarios/uuid-admin/activo')
        .set('Cookie', `token=${adminToken}`)
        .send({ activo: false })
        .expect(400);
    });
  });

  describe('GET /api/especialidades', () => {
    it('con cualquier usuario autenticado → 200', async () => {
      mockPrisma.db.especialidad.findMany.mockResolvedValue([
        {
          id_especialidad: 1,
          uuid_especialidad: 'uuid-esp-1',
          nombre_especialidad: 'eléctrica',
          descripcion: null,
          activo: true,
        },
      ]);

      const res = await request(app.getHttpServer())
        .get('/api/especialidades')
        .set('Cookie', `token=${tecnicoToken}`)
        .expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0].nombre_especialidad).toBe('eléctrica');
    });

    it('sin token → 401', async () => {
      await request(app.getHttpServer()).get('/api/especialidades').expect(401);
    });
  });

  describe('POST /api/especialidades', () => {
    it('ADMIN → 201', async () => {
      mockPrisma.db.especialidad.create.mockResolvedValue({
        id_especialidad: 99,
        uuid_especialidad: 'uuid-esp-99',
        nombre_especialidad: 'nueva',
        descripcion: 'desc',
        activo: true,
      });

      const res = await request(app.getHttpServer())
        .post('/api/especialidades')
        .set('Cookie', `token=${adminToken}`)
        .send({ nombre_especialidad: 'Nueva', descripcion: 'desc' })
        .expect(201);

      expect(res.body.nombre_especialidad).toBe('nueva');
    });

    it('TECNICO → 403', async () => {
      await request(app.getHttpServer())
        .post('/api/especialidades')
        .set('Cookie', `token=${tecnicoToken}`)
        .send({ nombre_especialidad: 'X' })
        .expect(403);
    });
  });
});
