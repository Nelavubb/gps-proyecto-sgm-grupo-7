import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Param,
  Patch,
  Delete,
  ParseIntPipe,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TicketsService } from './tickets.service';
import { ArchivoSubido } from '../common/uploads';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdatePriorityDto } from './dto/update-priority.dto';
import { CreatePriorityCatalogDto } from './dto/create-priority-catalog.dto';
import { UpdatePriorityCatalogDto } from './dto/update-priority-catalog.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { AssignTecnicoDto } from './dto/assign-tecnico.dto';
import { UpdateTicketCategoryDto } from './dto/update-ticket-category.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from 'express';

// Definimos la estructura exacta para que TypeScript deje de quejarse
interface RequestConUsuario extends Request {
  user: {
    sub: any;
    userId: number;
    email: string;
    rol: number;
    rol_nombre: string;
  };
}
// El controlador de tickets se encarga de recibir las solicitudes HTTP relacionadas con los tickets,
// validar los datos de entrada y delegar la lógica de negocio al TicketsService.
@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  // Endpoint para crear un nuevo ticket. El frontend enviará una solicitud POST a /api/tickets
  @Post()
  async create(
    @Body() createTicketDto: CreateTicketDto,
    @Req() req: RequestConUsuario,
  ) {
    // Ahora TypeScript sabe exactamente que 'sub' es un número
    const idCreador = req.user.userId;

    return await this.ticketsService.createTicket(idCreador, createTicketDto);
  }
  // Endpoint para listar tickets. El listado se filtra según el rol:
  // - USUARIO: solo los tickets que él creó
  // - TECNICO: solo los tickets que tiene asignados
  // - ADMIN / SUPERADMIN: todos los tickets
  @Get()
  async findAll(@Req() req: RequestConUsuario) {
    return await this.ticketsService.findAll(
      req.user.userId,
      req.user.rol_nombre,
    );
  }

  @Get('prioridades')
  async getPrioridades() {
    return await this.ticketsService.findPrioridades();
  }

  @Get('estados')
  async getEstados() {
    return await this.ticketsService.findEstados();
  }

  // Endpoint para obtener un ticket específico por su UUID.
  // La visibilidad se valida por rol dentro del service (creador / técnico
  // asignado / admin), igual que en el listado.
  @Get(':uuid')
  async findOne(@Param('uuid') uuid: string, @Req() req: RequestConUsuario) {
    return await this.ticketsService.findOneByUuid(
      uuid,
      req.user.userId,
      req.user.rol_nombre,
    );
  }

  @Patch(':uuid/priority')
  async updatePriority(
    @Param('uuid') uuid: string,
    @Body() updatePriorityDto: UpdatePriorityDto,
    @Req() req: RequestConUsuario,
  ) {
    const idUsuario = req.user.userId;
    return await this.ticketsService.updatePriority(
      uuid,
      updatePriorityDto,
      idUsuario,
    );
  }

  // Crear una prioridad nueva (Admin)
  @Post('prioridades')
  async createPriority(
    @Body() dto: CreatePriorityCatalogDto,
    @Req() req: RequestConUsuario,
  ) {
    return await this.ticketsService.createPriority(dto, req.user.userId);
  }

  // Modificar una prioridad (Admin)
  @Patch('prioridades/:id')
  async updatePriorityCatalog(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePriorityCatalogDto,
    @Req() req: RequestConUsuario,
  ) {
    return await this.ticketsService.updatePriorityCatalog(
      id,
      dto,
      req.user.userId,
    );
  }

  // Eliminar una prioridad (Admin)
  @Delete('prioridades/:id')
  async deletePriority(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestConUsuario,
  ) {
    return await this.ticketsService.deletePriority(id, req.user.userId);
  }

  @Patch(':uuid/estado')
  async updateTicketStatus(
    @Param('uuid') uuid: string,
    @Body() updateTicketStatusDto: UpdateTicketStatusDto,
    @Req() req: RequestConUsuario,
  ) {
    const idUsuario = req.user.userId;
    return await this.ticketsService.updateTicketStatus(
      uuid,
      updateTicketStatusDto,
      idUsuario,
    );
  }

  @Patch(':uuid/categoria')
  async updateCategory(
    @Param('uuid') uuid: string,
    @Body() dto: UpdateTicketCategoryDto,
    @Req() req: RequestConUsuario,
  ) {
    return await this.ticketsService.updateCategorias(
      uuid,
      dto,
      req.user.userId,
    );
  }

  @Post(':uuid/asignar')
  async assignTecnico(
    @Param('uuid') uuid: string,
    @Body() dto: AssignTecnicoDto,
    @Req() req: RequestConUsuario,
  ) {
    const idUsuarioAdmin = req.user.userId;
    return await this.ticketsService.assignTecnico(uuid, dto, idUsuarioAdmin);
  }

  // Subir una o varias evidencias (fotos/videos) a un ticket.
  // Campo del form-data: "archivos". Máximo 10 archivos; el límite de tamaño
  // (10MB) se valida en el service.
  @Post(':uuid/evidencias')
  @UseInterceptors(FilesInterceptor('archivos', 10))
  async uploadEvidencias(
    @Param('uuid') uuid: string,
    @UploadedFiles() archivos: ArchivoSubido[],
    @Req() req: RequestConUsuario,
  ) {
    return await this.ticketsService.addEvidencias(
      uuid,
      archivos,
      req.user.userId,
    );
  }
}
