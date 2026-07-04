import { Module } from '@nestjs/common';
import { UuidResolverModule } from '../common/helpers/uuid-resolver.module';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';

@Module({
  imports: [UuidResolverModule],
  controllers: [UsuariosController],
  providers: [UsuariosService],
  exports: [UsuariosService],
})
export class UsuariosModule {}
