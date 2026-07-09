import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { PrismaClientExceptionFilter } from './common/filters/prisma-client-exception.filter';
import {
  UPLOADS_DIR,
  UPLOADS_PUBLIC_PREFIX,
  ensureUploadsDir,
} from './common/uploads';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Solo descomentar en producción
  //app.set('trust proxy', 1);

  app.use(cookieParser());
  app.use(helmet());

  // Servir las evidencias (fotos/videos) como archivos estáticos BAJO /api/uploads.
  // Se sirve bajo /api a propósito: en el servidor el proxy inverso solo enruta
  // /api/* al backend; si colgaran de la raíz (/uploads), el proxy los mandaría
  // al frontend y devolvería el index.html en vez de la imagen.
  ensureUploadsDir();
  app.useStaticAssets(UPLOADS_DIR, { prefix: `/api${UPLOADS_PUBLIC_PREFIX}/` });

  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Registrar el filtro de excepciones como filtro global para manejar errores de Prisma
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new PrismaClientExceptionFilter(httpAdapter));

  await app.listen(process.env.PORT ?? 3000);
  console.log(
    `Servidor backend escuchando en http://localhost:${process.env.PORT ?? 3000}`,
  );
}
bootstrap().catch((error) => {
  console.error('Error al iniciar la aplicación:', error);
  process.exit(1);
});
