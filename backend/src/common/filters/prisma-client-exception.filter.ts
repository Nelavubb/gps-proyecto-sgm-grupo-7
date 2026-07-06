import { ArgumentsHost, Catch, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

// Este decorador le dice a NestJS que este filtro SOLO atrapará
// errores conocidos de Prisma (PrismaClientKnownRequestError)
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    switch (exception.code) {
      // P2002: Violación de restricción única (Ej. alguien intenta crear un rol que ya existe)
      case 'P2002': {
        const status = HttpStatus.CONFLICT;
        response.status(status).json({
          statusCode: status,
          error: 'Conflict',
          message:
            'Conflicto de datos: Ya existe un registro con este valor único.',
        });
        break;
      }
      // P2003: Fallo de llave foránea (Ej. intentan enviar un id_estado que no existe)
      case 'P2003': {
        const status = HttpStatus.BAD_REQUEST;
        response.status(status).json({
          statusCode: status,
          error: 'Bad Request',
          message:
            'Fallo de integridad referencial: Estás intentando relacionar un ID que no existe en el catálogo.',
        });
        break;
      }

      // P2025: Registro no encontrado (Típico al intentar actualizar o borrar un ID que no existe)
      case 'P2025': {
        const status = HttpStatus.NOT_FOUND;
        response.status(status).json({
          statusCode: status,
          error: 'Not Found',
          message:
            'El registro solicitado no fue encontrado en la base de datos.',
        });
        break;
      }

      // Si es un código de error de Prisma distinto, delegamos al comportamiento por defecto de NestJS
      default:
        super.catch(exception, host);
        break;
    }
  }
}
