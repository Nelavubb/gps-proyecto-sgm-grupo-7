import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Get,
  Param,
} from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from 'express';

// Definimos la estructura exacta para que TypeScript deje de quejarse
interface RequestConUsuario extends Request {
  user: {
    sub: any;
    userId: number;
    email: string;
    rol: number;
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
  // Endpoint para listar todos los tickets
  @Get()
  async findAll() {
    return await this.ticketsService.findAll();
  }
  // Endpoint para obtener un ticket específico por su UUID
  @Get(':uuid')
  async findOne(@Param('uuid') uuid: string) {
    // El frontend enviará /api/tickets/123e4567-e89b...
    return await this.ticketsService.findOneByUuid(uuid);
  }
}
