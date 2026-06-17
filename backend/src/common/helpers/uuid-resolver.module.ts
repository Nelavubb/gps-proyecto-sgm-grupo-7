import { Global, Module } from '@nestjs/common';
import { UuidResolverHelper } from './uuid-resolver.helper';

// @Global() igual que PrismaModule — disponible en toda la app
// sin necesidad de importarlo en cada módulo de dominio
@Global()
@Module({
    providers: [UuidResolverHelper],
    exports: [UuidResolverHelper],
})
export class UuidResolverModule { }
