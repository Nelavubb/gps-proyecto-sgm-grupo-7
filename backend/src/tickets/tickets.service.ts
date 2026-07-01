import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UuidResolverHelper } from '../common/helpers/uuid-resolver.helper';

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uuidResolver: UuidResolverHelper,
  ) {}

  // Método para crear un nuevo ticket
  async createTicket(userId: number, dto: CreateTicketDto) {
    const prioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: dto.id_prioridad },
    });

    if (!prioridad) {
      throw new NotFoundException('La prioridad seleccionada no es válida');
    }

    const fechaVencimiento = new Date();
    fechaVencimiento.setHours(
      fechaVencimiento.getHours() + prioridad.tiempo_sla_horas,
    );

    return this.prisma.db.$transaction(async (tx) => {
      const nuevoTicket = await tx.ticket.create({
        data: {
          titulo: dto.titulo,
          descripcion: dto.descripcion,
          ubicacion_texto: dto.ubicacion_texto,
          latitud: dto.latitud,
          longitud: dto.longitud,
          id_creador: userId,
          id_categoria_incidente: dto.id_categoria_incidente,
          id_prioridad: dto.id_prioridad,
          id_estado: dto.id_estado,
          fecha_vencimiento_sla: fechaVencimiento,
        },
      });

      await tx.historialTicket.create({
        data: {
          id_ticket: nuevoTicket.id_ticket,
          id_usuario_accion: userId,
          accion: 'CREACION_TICKET',
          valor_anterior: 'N/A',
          valor_nuevo: 'Ticket Abierto',
        },
      });

      return nuevoTicket;
    });
  }

  // Método adicional para listar tickets (útil para pruebas)
  async findAll() {
    return this.prisma.db.ticket.findMany({
      orderBy: { fecha_creacion: 'desc' }, // Los más nuevos primero
      include: {
        estado: true,
        prioridad: true,
        categoria_incidente: true,
        // Traemos al creador, pero OMITIMOS el password_hash por seguridad
        creador: {
          select: {
            uuid_usuario: true,
            nombre: true,
            apellido: true,
            email: true,
          },
        },
      },
    });
  }

  // Método para obtener el detalle de un ticket por su UUID público
  async findOneByUuid(uuid: string) {
    // 1. Usamos tu helper para traducir el UUID público al ID interno rápido
    const idInterno = await this.uuidResolver.resolveTicket(uuid);

    // 2. Buscamos el ticket con todas sus relaciones
    return this.prisma.db.ticket.findUnique({
      where: { id_ticket: idInterno },
      include: {
        estado: true,
        prioridad: true,
        categoria_incidente: true,
        creador: {
          select: {
            uuid_usuario: true,
            nombre: true,
            apellido: true,
          },
        },
        // Al ver el detalle, también traemos el historial para la línea de tiempo
        historial: {
          orderBy: { fecha_cambio: 'desc' },
          include: {
            usuario_accion: {
              select: { nombre: true, apellido: true },
            },
          },
        },
      },
    });
  }
}
