import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import type { RegisterUserResponse } from './auth.types';
import { type AllowedRole, RegisterUserDto } from './dto/register-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async registerUser(
    registerUserDto: RegisterUserDto,
  ): Promise<RegisterUserResponse> {
    const role: AllowedRole = registerUserDto.role ?? 'USUARIO';

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new InternalServerErrorException('JWT_SECRET no está configurado');
    }

    try {
      const hashedPassword = await bcrypt.hash(registerUserDto.password, 10);
      const roleRecord = await this.prisma.db.rol.upsert({
        where: {
          nombre_rol: role,
        },
        update: {},
        create: {
          nombre_rol: role,
        },
      });

      const user = await this.prisma.db.usuario.create({
        data: {
          nombre: registerUserDto.nombre,
          apellido: registerUserDto.apellido,
          email: registerUserDto.email,
          password_hash: hashedPassword,
          id_rol: roleRecord.id_rol,
        },
        include: {
          rol: {
            select: {
              nombre_rol: true,
            },
          },
        },
      });

      const accessToken = this.jwtService.sign(
        {
          sub: user.id_usuario,
          email: user.email,
          rol: user.id_rol,
          rol_nombre: user.rol.nombre_rol,
        },
        { secret: jwtSecret },
      );

      return {
        access_token: accessToken,
        user: {
          id: user.id_usuario,
          nombre: user.nombre,
          apellido: user.apellido,
          email: user.email,
          telefono: user.telefono,
          activo: user.activo,
          fecha_registro: user.fecha_registro,
          role: user.rol.nombre_rol as AllowedRole,
        },
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new BadRequestException('El correo ya está registrado');
      }

      throw error;
    }
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.db.usuario.findUnique({
      where: { email },
      include: {
        rol: {
          select: {
            nombre_rol: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales invalidas');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.activo) {
      throw new UnauthorizedException('Usuario desactivado');
    }

    const { password_hash: _, ...result } = user;
    void _;
    return result;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);

    const payload = {
      sub: user.id_usuario,
      email: user.email,
      rol: user.id_rol,
      rol_nombre: user.rol.nombre_rol,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id_usuario,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        telefono: user.telefono,
        activo: user.activo,
        fecha_registro: user.fecha_registro,
        role: user.rol.nombre_rol as AllowedRole,
      },
    };
  }
}
