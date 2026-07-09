import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { LoginDto } from './dto/login.dto';
import { RegisterUserDto } from './dto/register-user.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import type { RegisterUserResponse } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Genera un código numérico aleatorio de 6 dígitos.
   */
  private generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async registerUser(
    registerUserDto: RegisterUserDto,
  ): Promise<RegisterUserResponse> {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new InternalServerErrorException('JWT_SECRET no está configurado');
    }

    try {
      const hashedPassword = await bcrypt.hash(registerUserDto.password, 10);

      // Siempre asignar el rol USUARIO
      const roleRecord = await this.prisma.db.rol.upsert({
        where: { nombre_rol: 'USUARIO' },
        update: {},
        create: { nombre_rol: 'USUARIO' },
      });

      // Generar código de verificación
      const codigo = this.generateVerificationCode();
      const expiracion = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

      const newUser = await this.prisma.db.usuario.create({
        data: {
          nombre: registerUserDto.nombre,
          apellido: registerUserDto.apellido,
          email: registerUserDto.email,
          password_hash: hashedPassword,
          telefono: registerUserDto.telefono,
          id_rol: roleRecord.id_rol,
          email_verificado: false,
          codigo_verificacion: codigo,
          codigo_verificacion_expira: expiracion,
        },
      });

      // Enviar correo de verificación — si falla, eliminamos el usuario
      try {
        await this.mailService.sendVerificationCode(
          registerUserDto.email,
          registerUserDto.nombre,
          codigo,
        );
      } catch {
        // Rollback: eliminar el usuario recién creado
        await this.prisma.db.usuario.delete({
          where: { id_usuario: newUser.id_usuario },
        });
        throw new InternalServerErrorException(
          'No se pudo enviar el correo de verificación. Por favor, inténtalo de nuevo más tarde.',
        );
      }

      return {
        message:
          'Usuario registrado exitosamente. Se ha enviado un código de verificación a tu correo electrónico.',
        email: registerUserDto.email,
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

  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    const user = await this.prisma.db.usuario.findUnique({
      where: { email: verifyEmailDto.email },
      include: {
        rol: { select: { nombre_rol: true } },
      },
    });

    if (!user) {
      throw new BadRequestException(
        'No se encontró un usuario con ese correo.',
      );
    }

    if (user.email_verificado) {
      return { message: 'El correo ya ha sido verificado.' };
    }

    if (!user.codigo_verificacion || !user.codigo_verificacion_expira) {
      throw new BadRequestException(
        'No hay un código de verificación activo. Solicita un nuevo código.',
      );
    }

    if (new Date() > user.codigo_verificacion_expira) {
      throw new BadRequestException(
        'El código de verificación ha expirado. Solicita un nuevo código.',
      );
    }

    if (user.codigo_verificacion !== verifyEmailDto.codigo) {
      throw new BadRequestException('El código de verificación es incorrecto.');
    }

    // Marcar como verificado y limpiar código
    await this.prisma.db.usuario.update({
      where: { email: verifyEmailDto.email },
      data: {
        email_verificado: true,
        codigo_verificacion: null,
        codigo_verificacion_expira: null,
      },
    });

    const payload = {
      sub: user.id_usuario,
      email: user.email,
      rol: user.id_rol,
      rol_nombre: user.rol.nombre_rol,
    };

    return {
      message: 'Correo verificado exitosamente.',
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id_usuario,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        telefono: user.telefono,
        activo: user.activo,
        fecha_registro: user.fecha_registro,
        role: user.rol.nombre_rol,
      },
    };
  }

  async resendVerificationCode(email: string): Promise<{ message: string }> {
    const user = await this.prisma.db.usuario.findUnique({
      where: { email },
    });

    if (!user) {
      throw new BadRequestException(
        'No se encontró un usuario con ese correo.',
      );
    }

    if (user.email_verificado) {
      return { message: 'El correo ya ha sido verificado.' };
    }

    const codigo = this.generateVerificationCode();
    const expiracion = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.db.usuario.update({
      where: { email },
      data: {
        codigo_verificacion: codigo,
        codigo_verificacion_expira: expiracion,
      },
    });

    await this.mailService.sendVerificationCode(email, user.nombre, codigo);

    return {
      message: 'Se ha enviado un nuevo código de verificación a tu correo.',
    };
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

    if (!user.email_verificado) {
      throw new UnauthorizedException(
        'Debes verificar tu correo electrónico antes de iniciar sesión.',
      );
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
        role: user.rol.nombre_rol,
      },
    };
  }
}
