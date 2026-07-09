import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, TipoEvidencia } from '@prisma/client';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import {
  UPLOADS_DIR,
  UPLOADS_PUBLIC_PREFIX,
  ensureUploadsDir,
  type ArchivoSubido,
} from '../common/uploads';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdatePriorityDto } from './dto/update-priority.dto';
import { UuidResolverHelper } from '../common/helpers/uuid-resolver.helper';
import { CreatePriorityCatalogDto } from './dto/create-priority-catalog.dto';
import { UpdatePriorityCatalogDto } from './dto/update-priority-catalog.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { AssignTecnicoDto } from './dto/assign-tecnico.dto';
import { UpdateTicketCategoryDto } from './dto/update-ticket-category.dto';

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uuidResolver: UuidResolverHelper,
  ) {}

  // Método para crear un nuevo ticket
  async createTicket(userId: number, dto: CreateTicketDto) {
    // 1. Validar que la prioridad exista
    const prioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: dto.id_prioridad },
    });

    if (!prioridad) {
      throw new NotFoundException('La prioridad seleccionada no es válida');
    }

    // 2. Validar que TODAS las categorías seleccionadas existan en la BD
    const categoriasExistentes = await this.prisma.db.categoria.findMany({
      where: { id_categoria: { in: dto.ids_categorias } },
    });

    if (categoriasExistentes.length !== dto.ids_categorias.length) {
      throw new NotFoundException(
        'Una o más categorías seleccionadas no son válidas',
      );
    }

    // 3. Validar que la ubicación exista
    const ubicacion = await this.prisma.db.ubicacion.findUnique({
      where: { id_ubicacion: dto.id_ubicacion },
    });

    if (!ubicacion) {
      throw new NotFoundException('La ubicación seleccionada no es válida');
    }

    const fechaVencimiento = new Date();
    fechaVencimiento.setHours(
      fechaVencimiento.getHours() + prioridad.tiempo_sla_horas,
    );

    return this.prisma.db.$transaction(async (tx) => {
      // 3. Crear el ticket asociándolo a múltiples categorías mediante la tabla intermedia
      const nuevoTicket = await tx.ticket.create({
        data: {
          titulo: dto.titulo,
          descripcion: dto.descripcion,
          ubicacion_texto: dto.ubicacion_texto,
          id_ubicacion: dto.id_ubicacion,
          latitud: dto.latitud,
          longitud: dto.longitud,
          id_creador: userId,
          id_prioridad: dto.id_prioridad,
          id_estado: dto.id_estado,
          fecha_vencimiento_sla: fechaVencimiento,
          // Relación N:M
          categorias_ticket: {
            create: dto.ids_categorias.map((id) => ({
              id_categoria: id,
            })),
          },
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

  // Lista los tickets visibles para el usuario según su rol:
  // - ADMIN / SUPERADMIN: todos los tickets
  // - TECNICO: solo los tickets que tiene asignados
  // - USUARIO (o cualquier otro): solo los tickets que él creó
  async findAll(userId: number, rolNombre: string) {
    const rol = (rolNombre || '').toUpperCase();

    let where: Prisma.TicketWhereInput = {};
    if (rol === 'ADMIN' || rol === 'SUPERADMIN') {
      where = {};
    } else if (rol === 'TECNICO') {
      // Tickets donde el usuario figura como técnico en alguna asignación
      where = { asignaciones: { some: { id_tecnico: userId } } };
    } else {
      // Usuario final: solo lo que él creó
      where = { id_creador: userId };
    }

    return this.prisma.db.ticket.findMany({
      where,
      orderBy: { fecha_creacion: 'desc' }, // Los más nuevos primero
      include: {
        estado: true,
        prioridad: true,
        ubicacion: true,
        categorias_ticket: {
          include: {
            categoria: true,
          },
        },
        // Traemos al creador, pero OMITIMOS el password_hash por seguridad
        creador: {
          select: {
            uuid_usuario: true,
            nombre: true,
            apellido: true,
            email: true,
          },
        },
        validacion_cierre: {
          include: {
            usuario_validador: {
              select: {
                uuid_usuario: true,
                nombre: true,
                apellido: true,
              },
            },
          },
        },
        asignaciones: {
          include: {
            tecnico: {
              select: {
                uuid_usuario: true,
                nombre: true,
                apellido: true,
              },
            },
          },
        },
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

  // Método para obtener el detalle de un ticket por su UUID público.
  // Solo lo pueden ver: admin/superadmin, el creador, o un técnico asignado.
  async findOneByUuid(uuid: string, userId: number, rolNombre: string) {
    // 1. Usamos tu helper para traducir el UUID público al ID interno rápido
    const idInterno = await this.uuidResolver.resolveTicket(uuid);

    // 2. Buscamos el ticket con todas sus relaciones
    const ticket = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idInterno },
      include: {
        estado: true,
        prioridad: true,
        ubicacion: true,
        categorias_ticket: {
          include: {
            categoria: true,
          },
        },
        asignaciones: {
          include: {
            tecnico: {
              select: {
                id_usuario: true,
                uuid_usuario: true,
                nombre: true,
                apellido: true,
              },
            },
          },
        },
        creador: {
          select: {
            uuid_usuario: true,
            nombre: true,
            apellido: true,
          },
        },
        evidencias: {
          include: {
            usuario: {
              select: { nombre: true, apellido: true },
            },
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

    if (!ticket) {
      throw new NotFoundException('El ticket no existe');
    }

    // 3. Autorización a nivel de recurso: además del listado (findAll), el
    // detalle también valida el rol para que nadie abra un ticket ajeno por UUID.
    const rol = (rolNombre || '').toUpperCase();
    const esAdmin = rol === 'ADMIN' || rol === 'SUPERADMIN';
    const esCreador = ticket.id_creador === userId;
    const esTecnicoAsignado = ticket.asignaciones.some(
      (a) => a.id_tecnico === userId,
    );

    if (!esAdmin && !esCreador && !esTecnicoAsignado) {
      throw new ForbiddenException('No tienes permiso para ver este ticket');
    }

    return ticket;
  }

  // Guarda una o varias evidencias (fotos/videos) de un ticket.
  // Los archivos llegan en memoria (memoryStorage) y se escriben a UPLOADS_DIR;
  // en la BD guardamos solo la ruta relativa (ej. /uploads/abc.jpg) para que
  // sea portable entre entornos (local / servidor).
  private static readonly MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

  async addEvidencias(uuid: string, archivos: ArchivoSubido[], userId: number) {
    if (!archivos || archivos.length === 0) {
      throw new BadRequestException('No se envió ningún archivo');
    }

    // Verificar que el ticket exista (y traducir UUID → id interno)
    const idTicket = await this.uuidResolver.resolveTicket(uuid);
    const ticket = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
    });
    if (!ticket) {
      throw new NotFoundException('El ticket no existe');
    }

    // Validar tipo y tamaño ANTES de escribir nada a disco
    for (const archivo of archivos) {
      const esImagen = archivo.mimetype.startsWith('image/');
      const esVideo = archivo.mimetype.startsWith('video/');
      if (!esImagen && !esVideo) {
        throw new BadRequestException(
          `Tipo de archivo no permitido: ${archivo.mimetype}. Solo se aceptan imágenes o videos`,
        );
      }
      if (archivo.size > TicketsService.MAX_FILE_BYTES) {
        throw new BadRequestException(
          `El archivo ${archivo.originalname} supera el límite de 10MB`,
        );
      }
    }

    ensureUploadsDir();

    const creadas: unknown[] = [];
    for (const archivo of archivos) {
      const esImagen = archivo.mimetype.startsWith('image/');

      // Las imágenes se convierten a WebP (calidad 80) para que ocupen menos
      // espacio; los videos se guardan tal cual.
      let buffer = archivo.buffer;
      let extension = extname(archivo.originalname);
      if (esImagen) {
        buffer = await sharp(archivo.buffer).webp({ quality: 80 }).toBuffer();
        extension = '.webp';
      }

      const nombreArchivo = `${randomUUID()}${extension}`;
      writeFileSync(join(UPLOADS_DIR, nombreArchivo), buffer);

      const evidencia = await this.prisma.db.evidencia.create({
        data: {
          id_ticket: idTicket,
          id_usuario: userId,
          url_archivo: `${UPLOADS_PUBLIC_PREFIX}/${nombreArchivo}`,
          tipo_evidencia: esImagen ? TipoEvidencia.Imagen : TipoEvidencia.Video,
        },
      });
      creadas.push(evidencia);
    }

    return creadas;
  }

  async updatePriority(uuid: string, dto: UpdatePriorityDto, userId: number) {
    // Buscar el usuario que realiza la acción e incluir su Rol
    const usuarioAccion = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
      include: { rol: true },
    });

    // Si no existe o no tiene rol de ADMIN o SUPERADMIN, denegar acceso
    if (
      !usuarioAccion ||
      (usuarioAccion.rol.nombre_rol !== 'ADMIN' &&
        usuarioAccion.rol.nombre_rol !== 'SUPERADMIN')
    ) {
      throw new ForbiddenException(
        'No tienes permisos (rol de Administrador) para cambiar la prioridad de un ticket',
      );
    }

    // 1. Traducir el UUID público al ID interno rápido usando el helper del proyecto
    const idTicket = await this.uuidResolver.resolveTicket(uuid);

    // 2. Obtener el estado actual del ticket y su prioridad previa
    const ticketActual = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
      include: { prioridad: true, estado: true },
    });

    if (!ticketActual) {
      throw new NotFoundException('El ticket no existe');
    }

    if (ticketActual.estado?.es_estado_final) {
      throw new ForbiddenException(
        'No se pueden modificar los datos de un ticket finalizado',
      );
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
          categorias_ticket: {
            include: {
              categoria: true,
            },
          },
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

  async assignTecnico(
    ticketUuid: string,
    dto: AssignTecnicoDto,
    adminUserId: number,
  ) {
    // 1. Validar que el usuario que asigna sea ADMIN
    await this.checkAdminRole(adminUserId);

    // 2. Resolver el ID del ticket
    const idTicket = await this.uuidResolver.resolveTicket(ticketUuid);

    // 3. Resolver el ID del técnico y comprobar que exista
    const idTecnico = await this.uuidResolver.resolveUsuario(dto.uuid_tecnico);
    const tecnico = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: idTecnico },
      include: { rol: true },
    });

    if (!tecnico || tecnico.rol.nombre_rol !== 'TECNICO') {
      throw new NotFoundException(
        'El usuario seleccionado no es un técnico válido',
      );
    }

    // 4. Obtener información del ticket actual
    const ticketActual = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
      include: { estado: true },
    });

    if (!ticketActual) {
      throw new NotFoundException('El ticket no existe');
    }

    if (ticketActual.estado?.es_estado_final) {
      throw new ForbiddenException(
        'No se pueden modificar los datos de un ticket finalizado',
      );
    }

    // 5. Ejecutar la transacción
    return this.prisma.db.$transaction(async (tx) => {
      // Crear registro de asignación directo
      const asignacion = await tx.asignacionTicket.create({
        data: {
          id_ticket: idTicket,
          id_tecnico: idTecnico,
          estado_asignacion: 'Asignado',
        },
      });

      // Actualizar el estado del ticket a "Asignado" (ID 2 en el catálogo)
      await tx.ticket.update({
        where: { id_ticket: idTicket },
        data: {
          id_estado: 2, // Estado Asignado
        },
      });

      // Registrar la acción en el historial
      await tx.historialTicket.create({
        data: {
          id_ticket: idTicket,
          id_usuario_accion: adminUserId,
          accion: 'ASIGNACION_TECNICO',
          valor_anterior: ticketActual.estado.nombre_estado,
          valor_nuevo: `Asignado a técnico: ${tecnico.nombre} ${tecnico.apellido}`,
        },
      });

      // Registrar también el cambio de estado en el historial
      await tx.historialTicket.create({
        data: {
          id_ticket: idTicket,
          id_usuario_accion: adminUserId,
          accion: 'CAMBIO_ESTADO',
          valor_anterior: ticketActual.estado.nombre_estado,
          valor_nuevo: 'Asignado',
        },
      });

      return asignacion;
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
    if (
      !usuario ||
      (usuario.rol.nombre_rol !== 'ADMIN' &&
        usuario.rol.nombre_rol !== 'SUPERADMIN')
    ) {
      throw new ForbiddenException(
        'No tienes permisos (rol de Administrador) para realizar esta acción',
      );
    }
  }

  async createPriority(dto: CreatePriorityCatalogDto, userId: number) {
    await this.checkAdminRole(userId);
    // Comprobar si ya existe una prioridad con ese nombre
    const existe = await this.prisma.db.prioridadTicket.findUnique({
      where: { nombre_prioridad: dto.nombre_prioridad },
    });
    if (existe) {
      throw new BadRequestException(
        'Ya existe una prioridad registrada con ese nombre',
      );
    }
    return this.prisma.db.prioridadTicket.create({
      data: {
        nombre_prioridad: dto.nombre_prioridad,
        tiempo_sla_horas: dto.tiempo_sla_horas,
      },
    });
  }

  async updatePriorityCatalog(
    id: number,
    dto: UpdatePriorityCatalogDto,
    userId: number,
  ) {
    await this.checkAdminRole(userId);
    const prioridad = await this.prisma.db.prioridadTicket.findUnique({
      where: { id_prioridad: id },
    });
    if (!prioridad) {
      throw new NotFoundException(
        'La prioridad que intentas actualizar no existe',
      );
    }
    // Si se quiere cambiar el nombre, verificar que no cause conflicto con otro existente
    if (
      dto.nombre_prioridad &&
      dto.nombre_prioridad !== prioridad.nombre_prioridad
    ) {
      const duplicado = await this.prisma.db.prioridadTicket.findUnique({
        where: { nombre_prioridad: dto.nombre_prioridad },
      });
      if (duplicado) {
        throw new BadRequestException(
          'Ya existe otra prioridad registrada con ese nombre',
        );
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
      throw new NotFoundException(
        'La prioridad que intentas eliminar no existe',
      );
    }
    // IMPORTANTE: Comprobar si hay algún ticket activo usando esta prioridad
    const ticketUsaPrioridad = await this.prisma.db.ticket.findFirst({
      where: { id_prioridad: id },
    });
    if (ticketUsaPrioridad) {
      throw new BadRequestException(
        'No se puede eliminar esta prioridad porque está asignada a uno o más tickets',
      );
    }
    return this.prisma.db.prioridadTicket.delete({
      where: { id_prioridad: id },
    });
  }

  async findEstados() {
    return this.prisma.db.estadoTicket.findMany({
      orderBy: { id_estado: 'asc' },
    });
  }

  async updateTicketStatus(
    uuid: string,
    dto: UpdateTicketStatusDto,
    userId: number,
  ) {
    // A. Traducir UUID a ID interno
    const idTicket = await this.uuidResolver.resolveTicket(uuid);
    // B. Obtener el ticket con su estado actual y técnicos que aceptaron la asignación
    const ticket = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
      include: {
        estado: true,
        asignaciones: {
          where: { estado_asignacion: 'Asignado' }, // Solo técnicos asignados
          select: { id_tecnico: true },
        },
      },
    });
    if (!ticket) {
      throw new NotFoundException('El ticket no existe');
    }

    if (ticket.estado?.es_estado_final) {
      throw new ForbiddenException(
        'El ticket ya está finalizado y no puede cambiar de estado',
      );
    }
    // C. Obtener el nuevo estado solicitado
    const nuevoEstado = await this.prisma.db.estadoTicket.findUnique({
      where: { id_estado: dto.id_estado },
    });
    if (!nuevoEstado) {
      throw new NotFoundException('El estado seleccionado no es válido');
    }
    // Si el estado no cambió, retornar de inmediato
    if (ticket.id_estado === dto.id_estado) {
      return ticket;
    }
    // D. VALIDACIÓN DE SEGURIDAD (Solo Admin o Técnico asignado que aceptó)
    const usuario = await this.prisma.db.usuario.findUnique({
      where: { id_usuario: userId },
      include: { rol: true },
    });
    const esAdmin =
      usuario?.rol.nombre_rol === 'ADMIN' ||
      usuario?.rol.nombre_rol === 'SUPERADMIN';
    const esTecnicoAsignado = ticket.asignaciones.some(
      (asig) => asig.id_tecnico === userId,
    );
    if (!esAdmin && !esTecnicoAsignado) {
      throw new ForbiddenException(
        'No tienes permisos para cambiar el estado de este ticket (debes ser administrador o el técnico asignado)',
      );
    }
    // E. Ejecutar la actualización en una transacción
    return this.prisma.db.$transaction(async (tx) => {
      // Si el estado es final (ej. Finalizado), registramos la fecha de cierre
      const fechaCierre = nuevoEstado.es_estado_final ? new Date() : null;
      // Actualizar el estado y fecha de cierre del ticket
      const ticketActualizado = await tx.ticket.update({
        where: { id_ticket: idTicket },
        data: {
          id_estado: dto.id_estado,
          fecha_cierre: fechaCierre,
        },
        include: {
          estado: true,
          prioridad: true,
          categorias_ticket: {
            include: {
              categoria: true,
            },
          },
        },
      });
      // Si se está FINALIZANDO el ticket, creamos obligatoriamente la validación de cierre (1-1)
      if (nuevoEstado.es_estado_final) {
        // Si ya existía una validación anterior, la actualizamos; si no, la creamos
        await tx.validacionCierre.upsert({
          where: { id_ticket: idTicket },
          update: {
            id_usuario_validador: userId,
            es_aprobado: true,
            comentario_cierre: dto.comentario_cierre || 'Ticket finalizado',
            fecha_validacion: new Date(),
          },
          create: {
            id_ticket: idTicket,
            id_usuario_validador: userId,
            es_aprobado: true,
            comentario_cierre: dto.comentario_cierre || 'Ticket finalizado',
          },
        });
      }
      // Registrar el cambio en la bitácora histórica
      await tx.historialTicket.create({
        data: {
          id_ticket: idTicket,
          id_usuario_accion: userId,
          accion: 'CAMBIO_ESTADO',
          valor_anterior: ticket.estado.nombre_estado,
          valor_nuevo: dto.comentario_cierre
            ? `${nuevoEstado.nombre_estado} - Nota: ${dto.comentario_cierre}`
            : nuevoEstado.nombre_estado,
        },
      });
      return ticketActualizado;
    });
  }

  async updateCategorias(
    ticketUuid: string,
    dto: UpdateTicketCategoryDto,
    adminUserId: number,
  ) {
    await this.checkAdminRole(adminUserId);

    const idTicket = await this.uuidResolver.resolveTicket(ticketUuid);

    const ticketActual = await this.prisma.db.ticket.findUnique({
      where: { id_ticket: idTicket },
      include: { estado: true },
    });
    if (!ticketActual) {
      throw new NotFoundException('El ticket no existe');
    }

    if (ticketActual.estado?.es_estado_final) {
      throw new ForbiddenException(
        'No se pueden modificar los datos de un ticket finalizado',
      );
    }

    const categoriasExistentes = await this.prisma.db.categoria.findMany({
      where: { id_categoria: { in: dto.ids_categorias } },
    });
    if (categoriasExistentes.length !== dto.ids_categorias.length) {
      throw new BadRequestException('Una o más categorías no son válidas');
    }

    return this.prisma.db.$transaction(async (tx) => {
      await tx.categoriasTicket.deleteMany({
        where: { id_ticket: idTicket },
      });

      await tx.categoriasTicket.createMany({
        data: dto.ids_categorias.map((id_categoria) => ({
          id_ticket: idTicket,
          id_categoria,
        })),
      });

      const nombresCategorias = categoriasExistentes
        .map((c) => c.nombre_categoria)
        .join(', ');
      await tx.historialTicket.create({
        data: {
          id_ticket: idTicket,
          id_usuario_accion: adminUserId,
          accion: 'CAMBIO_CATEGORIA',
          valor_anterior: 'N/A',
          valor_nuevo: `Nuevas categorías: ${nombresCategorias}`,
        },
      });

      return await tx.ticket.findUnique({
        where: { id_ticket: idTicket },
        include: { categorias_ticket: { include: { categoria: true } } },
      });
    });
  }
}
