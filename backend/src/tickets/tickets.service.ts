import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdatePriorityDto } from './dto/update-priority.dto';
import { UuidResolverHelper } from '../common/helpers/uuid-resolver.helper';
import { CreatePriorityCatalogDto } from './dto/create-priority-catalog.dto';
import { UpdatePriorityCatalogDto } from './dto/update-priority-catalog.dto';

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uuidResolver: UuidResolverHelper,
  ) { }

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

  async updatePriority(uuid: string, dto: UpdatePriorityDto, userId: number) {
    // Buscar el usuario que realiza la acción e incluir su Rol
    const usuarioAccion = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
      include: { rol: true },
    });

    // Si no existe o no tiene rol de ADMIN, denegar acceso
    if (!usuarioAccion || usuarioAccion.rol.nombre_rol !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos (rol de Administrador) para cambiar la prioridad de un ticket');
    }

    // 1. Traducir el UUID público al ID interno rápido usando el helper del proyecto
    const idTicket = await this.uuidResolver.resolveTicket(uuid);

    // 2. Obtener el estado actual del ticket y su prioridad previa
    const ticketActual = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
      include: { prioridad: true },
    });

    if (!ticketActual) {
      throw new NotFoundException('El ticket no existe');
    }

    // 3. Validar que la nueva prioridad sea una opción registrada
    const nuevaPrioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: dto.id_prioridad },
    });

    if (!nuevaPrioridad) {
      throw new NotFoundException('La prioridad seleccionada no es válida');
    }

    // Si la prioridad no cambió, evitamos trabajo extra en base de datos
    if (ticketActual.id_prioridad === dto.id_prioridad) {
      return ticketActual;
    }

    // 4. Recalcular la fecha de vencimiento del SLA
    // Se debe calcular sumando las horas de la prioridad a la FECHA DE CREACIÓN original
    const nuevaFechaVencimiento = new Date(ticketActual.fecha_creacion);
    nuevaFechaVencimiento.setHours(
      nuevaFechaVencimiento.getHours() + nuevaPrioridad.tiempo_sla_horas,
    );

    // 5. Ejecutar la actualización del ticket y el registro en el historial en una transacción
    return this.prisma.db.$transaction(async (tx) => {
      // Actualización de la prioridad y SLA en la tabla de Ticket
      const ticketActualizado = await tx.ticket.update({
        where: { id_ticket: idTicket },
        data: {
          id_prioridad: dto.id_prioridad,
          fecha_vencimiento_sla: nuevaFechaVencimiento,
        },
        include: {
          estado: true,
          prioridad: true,
          categoria_incidente: true,
        },
      });

      // Registro del cambio en el Historial del Ticket (auditoría)
      await tx.historialTicket.create({
        data: {
          id_ticket: idTicket,
          id_usuario_accion: userId,
          accion: 'CAMBIO_PRIORIDAD',
          valor_anterior: ticketActual.prioridad.nombre_prioridad,
          valor_nuevo: nuevaPrioridad.nombre_prioridad,
        },
      });

      return ticketActualizado;
    });
  }

  async findPrioridades() {
    return this.prisma.db.prioridadTicket.findMany({
      orderBy: { id_prioridad: 'asc' },
    });
  }

  private async checkAdminRole(userId: number): Promise<void> {
    const usuario = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
      include: { rol: true },
    });
    if (!usuario || usuario.rol.nombre_rol !== 'ADMIN') {
      throw new ForbiddenException('No tienes permisos (rol de Administrador) para realizar esta acción');
    }
  }

  async createPriority(dto: CreatePriorityCatalogDto, userId: number) {
    await this.checkAdminRole(userId);
    // Comprobar si ya existe una prioridad con ese nombre
    const existe = await this.prisma.db.prioridadTicket.findUnique({
      where: { nombre_prioridad: dto.nombre_prioridad },
    });
    if (existe) {
      throw new BadRequestException('Ya existe una prioridad registrada con ese nombre');
    }
    return this.prisma.db.prioridadTicket.create({
      data: {
        nombre_prioridad: dto.nombre_prioridad,
        tiempo_sla_horas: dto.tiempo_sla_horas,
      },
    });
  }

  async updatePriorityCatalog(id: number, dto: UpdatePriorityCatalogDto, userId: number) {
    await this.checkAdminRole(userId);
    const prioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: id },
    });
    if (!prioridad) {
      throw new NotFoundException('La prioridad que intentas actualizar no existe');
    }
    // Si se quiere cambiar el nombre, verificar que no cause conflicto con otro existente
    if (dto.nombre_prioridad && dto.nombre_prioridad !== prioridad.nombre_prioridad) {
      const duplicado = await this.prisma.db.prioridadTicket.findUnique({
        where: { nombre_prioridad: dto.nombre_prioridad },
      });
      if (duplicado) {
        throw new BadRequestException('Ya existe otra prioridad registrada con ese nombre');
      }
    }
    return this.prisma.db.prioridadTicket.update({
      where: { id_prioridad: id },
      data: dto,
    });
  }

  async deletePriority(id: number, userId: number) {
    await this.checkAdminRole(userId);
    const prioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: id },
    });
    if (!prioridad) {
      throw new NotFoundException('La prioridad que intentas eliminar no existe');
    }
    // IMPORTANTE: Comprobar si hay algún ticket activo usando esta prioridad
    const ticketUsaPrioridad = await this.prisma.db.ticket.findFirst({
      where: { id_prioridad: id },
    });
    if (ticketUsaPrioridad) {
      throw new BadRequestException('No se puede eliminar esta prioridad porque está asignada a uno o más tickets');
    }
    return this.prisma.db.prioridadTicket.delete({
      where: { id_prioridad: id },
    });
  }
}
