import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UuidResolverModule } from './common/helpers/uuid-resolver.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CategoriasModule } from './categorias/categorias.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UuidResolverModule,
    UsuariosModule,
    CategoriasModule,
  ],
})
export class AppModule {}
