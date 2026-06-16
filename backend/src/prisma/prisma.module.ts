import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() //hace que PrismaService esté disponible en TODA la app sin re-importar.
@Module({
  providers: [PrismaService],
  exports: [PrismaService], //exportarlo es obligatorio para que otros módulos lo usen.
})
export class PrismaModule {}
