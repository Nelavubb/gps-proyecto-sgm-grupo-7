import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UuidResolverModule } from './common/helpers/uuid-resolver.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CategoriasModule } from './categorias/categorias.module';
import { UbicacionesModule } from './ubicaciones/ubicaciones.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // Configuración del Rate Limit global
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // Ventana de tiempo: 1 minuto (en milisegundos)
        limit: 60, // Límite: 60 peticiones por minuto por IP
      },
    ]),

    PrismaModule,
    AuthModule,
    UuidResolverModule,
    TicketsModule,
    UsuariosModule,
    CategoriasModule,
    UbicacionesModule,
  ],
  providers: [
    // Registro del guard de forma global para proteger todos los módulos
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
