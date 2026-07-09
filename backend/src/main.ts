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

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(cookieParser());

  // Servir las evidencias (fotos/videos) como archivos estáticos en /uploads.
  // No se ve afectado por el global prefix 'api': /uploads/xxx.jpg cuelga de la raíz.
  ensureUploadsDir();
  app.useStaticAssets(UPLOADS_DIR, { prefix: `${UPLOADS_PUBLIC_PREFIX}/` });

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
