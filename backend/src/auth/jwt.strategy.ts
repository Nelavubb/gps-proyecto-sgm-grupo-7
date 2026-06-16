import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        process.env.JWT_SECRET || 'cambiar_por_un_string_seguro_en_produccion',
    });
  }

  validate(payload: { sub: number; email: string; rol: number }) {
    return { userId: payload.sub, email: payload.email, rol: payload.rol };
  }
}
