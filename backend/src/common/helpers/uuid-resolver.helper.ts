import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// UuidResolverHelper centraliza la traducción de UUID público → ID interno.
// Se inyecta en cualquier service que necesite operar con entidades por UUID.
@Injectable()
export class UuidResolverHelper {
  constructor(private readonly prisma: PrismaService) {}

  // ── TICKET ──────────────────────────────────────────────
  async resolveTicket(uuid: string): Promise<number> {
    const record = await this.prisma.db.ticket.findUnique({
      where: { uuid_ticket: uuid },
      select: { id_ticket: true }, // select solo el id — más eficiente que traer todo
    });
    if (!record)
      throw new NotFoundException(`Ticket con UUID ${uuid} no encontrado`);
    return record.id_ticket;
  }

  // ── USUARIO ─────────────────────────────────────────────
  async resolveUsuario(uuid: string): Promise<number> {
    const record = await this.prisma.db.usuario.findUnique({
      where: { uuid_usuario: uuid },
      select: { id_usuario: true },
    });
    if (!record)
      throw new NotFoundException(`Usuario con UUID ${uuid} no encontrado`);
    return record.id_usuario;
  }

  // ── EVIDENCIA ────────────────────────────────────────────
  async resolveEvidencia(uuid: string): Promise<number> {
    const record = await this.prisma.db.evidencia.findUnique({
      where: { uuid_evidencia: uuid },
      select: { id_evidencia: true },
    });
    if (!record)
      throw new NotFoundException(`Evidencia con UUID ${uuid} no encontrada`);
    return record.id_evidencia;
  }

  // ── COMENTARIO_TICKET ────────────────────────────────────
  async resolveComentario(uuid: string): Promise<number> {
    const record = await this.prisma.db.comentarioTicket.findUnique({
      where: { uuid_comentario_ticket: uuid },
      select: { id_comentario_ticket: true },
    });
    if (!record)
      throw new NotFoundException(`Comentario con UUID ${uuid} no encontrado`);
    return record.id_comentario_ticket;
  }

  // ── ASIGNACION_TICKET ────────────────────────────────────
  async resolveAsignacion(uuid: string): Promise<number> {
    const record = await this.prisma.db.asignacionTicket.findUnique({
      where: { uuid_asignacion_ticket: uuid },
      select: { id_asignacion_ticket: true },
    });
    if (!record)
      throw new NotFoundException(`Asignación con UUID ${uuid} no encontrada`);
    return record.id_asignacion_ticket;
  }

  // ── VALIDACION_CIERRE ────────────────────────────────────
  async resolveValidacion(uuid: string): Promise<number> {
    const record = await this.prisma.db.validacionCierre.findUnique({
      where: { uuid_validacion_cierre: uuid },
      select: { id_validacion: true },
    });
    if (!record)
      throw new NotFoundException(`Validación con UUID ${uuid} no encontrada`);
    return record.id_validacion;
  }
}
