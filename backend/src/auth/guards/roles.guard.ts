import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

interface RequestUser {
  userId?: number;
  rol?: number;
  rol_nombre?: string;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();
    const user = request.user;

    if (!user || !user.userId) {
      throw new ForbiddenException('Acceso denegado: usuario no autenticado');
    }

    let rolNombre = user.rol_nombre;
    if (!rolNombre) {
      const userWithRol = await this.prisma.db.usuario.findUnique({
        where: { id_usuario: user.userId },
        include: { rol: { select: { nombre_rol: true } } },
      });
      rolNombre = userWithRol?.rol.nombre_rol;
    }

    if (!rolNombre) {
      throw new ForbiddenException('Acceso denegado: rol no encontrado');
    }

    const hasRole = requiredRoles.includes(rolNombre);
    if (!hasRole) {
      throw new ForbiddenException(
        'Acceso denegado: no tiene permisos para realizar esta acción',
      );
    }

    return true;
  }
}
