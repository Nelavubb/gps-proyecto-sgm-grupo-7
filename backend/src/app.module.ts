import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UuidResolverModule } from './common/helpers/uuid-resolver.module';

@Module({
  imports: [PrismaModule, AuthModule, UuidResolverModule,],
})
export class AppModule { }
