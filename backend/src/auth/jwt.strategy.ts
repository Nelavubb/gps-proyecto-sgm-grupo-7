import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import type { Request } from 'express';

function cookieExtractor(req: Request): string | null {
  return (req?.cookies as Record<string, string>)?.token ?? null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: cookieExtractor,
      ignoreExpiration: false,
      secretOrKey:
        process.env.JWT_SECRET || 'cambiar_por_un_string_seguro_en_produccion',
    });
  }

  validate(payload: {
    sub: number;
    email: string;
    rol: number;
    rol_nombre: string;
  }) {
    return {
      userId: payload.sub,
      email: payload.email,
      rol: payload.rol,
      rol_nombre: payload.rol_nombre,
    };
  }
}
