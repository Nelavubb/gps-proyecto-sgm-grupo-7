import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const cookieParser = require('cookie-parser') as (
  opts?: unknown,
) => (req: unknown, res: unknown, next: () => void) => void;

interface UserResponse {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  role: string;
}

interface MeResponse {
  user: { userId: number; email: string; rol: number };
}

interface LogoutResponse {
  message: string;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const TEST_EMAIL = `e2e_auth_${Date.now()}@test.com`;
  const TEST_PASSWORD = 'Test1234!TestE2e';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.db.usuario.deleteMany({
      where: { email: { contains: 'e2e_auth_' } },
    });
    await app.close();
  });

  describe('POST /api/auth/register', () => {
    it('datos válidos → 201 + cookie token + user', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          nombre: 'E2E',
          apellido: 'Test',
          email: TEST_EMAIL,
          password: TEST_PASSWORD,
        })
        .expect(201)
        .expect((res) => {
          const body = res.body as {
            user: UserResponse;
            access_token?: string;
          };
          expect(body.user).toBeDefined();
          expect(body.user.email).toBe(TEST_EMAIL);
          expect(body.access_token).toBeUndefined();
          const cookies = res.headers['set-cookie'] as string[];
          expect(cookies).toBeDefined();
          expect(cookies[0]).toContain('token=');
          expect(cookies[0]).toContain('HttpOnly');
        });
    });

    it('email duplicado → 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          nombre: 'E2E',
          apellido: 'Dup',
          email: TEST_EMAIL,
          password: TEST_PASSWORD,
        })
        .expect(400);
    });

    it('datos inválidos (sin email) → 400', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          nombre: 'E2E',
          apellido: 'Test',
          password: TEST_PASSWORD,
        })
        .expect(400);
    });

    it('password corta → 400', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          nombre: 'E2E',
          apellido: 'Test',
          email: 'short@test.com',
          password: '123',
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('credenciales válidas → 200 + cookie token + user', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
        .expect(200)
        .expect((res) => {
          const body = res.body as {
            user: UserResponse;
            access_token?: string;
          };
          expect(body.user).toBeDefined();
          expect(body.user.email).toBe(TEST_EMAIL);
          expect(body.access_token).toBeUndefined();
          const cookies = res.headers['set-cookie'] as string[];
          expect(cookies).toBeDefined();
          expect(cookies[0]).toContain('token=');
        });
    });

    it('password incorrecta → 401', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: TEST_EMAIL, password: 'wrong-password' })
        .expect(401);
    });

    it('email inexistente → 401', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'noexiste@test.com', password: TEST_PASSWORD })
        .expect(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('limpia la cookie token', () => {
      return request(app.getHttpServer())
        .post('/api/auth/logout')
        .expect(200)
        .expect((res) => {
          const body = res.body as LogoutResponse;
          expect(body.message).toBe('Sesión cerrada');
          const cookies = res.headers['set-cookie'] as string[];
          expect(cookies).toBeDefined();
          expect(cookies[0]).toContain('token=;');
        });
    });
  });

  describe('POST /api/auth/me', () => {
    it('sin cookie → 401', () => {
      return request(app.getHttpServer()).post('/api/auth/me').expect(401);
    });

    it('con cookie válida → 200 + user', async () => {
      const agent = request.agent(app.getHttpServer());

      await agent
        .post('/api/auth/login')
        .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
        .expect(200);

      await agent
        .post('/api/auth/me')
        .expect(200)
        .expect((res) => {
          const body = res.body as MeResponse;
          expect(body.user).toBeDefined();
          expect(body.user.email).toBe(TEST_EMAIL);
        });
    });
  });
});
