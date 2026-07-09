import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { ToggleActivoDto } from './dto/toggle-activo.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { VerifyEmailChangeDto } from './dto/verify-email-change.dto';
import {
  type AuthenticatedUser,
  type FindAllFilters,
  UsuariosService,
} from './usuarios.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'SUPERADMIN')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: Request, @Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(
      this.toAuthenticatedUser(req),
      createUsuarioDto,
    );
  }

  @Patch('me')
  @Roles() // Sobrescribe el guardia de roles para permitir a cualquiera
  updateMe(@Req() req: Request, @Body() updateMeDto: UpdateMeDto) {
    const user = this.toAuthenticatedUser(req);
    return this.usuariosService.updateMe(user.userId, updateMeDto);
  }

  @Post('me/verify-email')
  @Roles() // Sobrescribe el guardia de roles para permitir a cualquiera
  @HttpCode(HttpStatus.OK)
  verifyEmailChange(
    @Req() req: Request,
    @Body() verifyDto: VerifyEmailChangeDto,
  ) {
    const user = this.toAuthenticatedUser(req);
    return this.usuariosService.verifyEmailChange(user.userId, verifyDto);
  }

  @Get()
  findAll(@Req() req: Request, @Query() query: Record<string, string>) {
    const filters: FindAllFilters = {};
    if (query['activo'] !== undefined) {
      filters.activo = query['activo'] === 'true';
    }
    if (query['id_rol'] !== undefined) {
      const parsed = Number.parseInt(query['id_rol'], 10);
      if (!Number.isNaN(parsed)) filters.id_rol = parsed;
    }
    if (query['id_categoria'] !== undefined) {
      const parsed = Number.parseInt(query['id_categoria'], 10);
      if (!Number.isNaN(parsed)) filters.id_categoria = parsed;
    }
    if (query['q'] !== undefined) {
      filters.q = query['q'];
    }
    if (query['page'] !== undefined) {
      const parsed = Number.parseInt(query['page'], 10);
      if (!Number.isNaN(parsed) && parsed > 0) filters.page = parsed;
    }
    if (query['limit'] !== undefined) {
      const parsed = Number.parseInt(query['limit'], 10);
      if (!Number.isNaN(parsed) && parsed > 0) filters.limit = parsed;
    }
    return this.usuariosService.findAll(this.toAuthenticatedUser(req), filters);
  }

  @Get(':uuid')
  findOne(@Param('uuid') uuid: string) {
    return this.usuariosService.findOne(uuid);
  }

  @Patch(':uuid')
  update(
    @Req() req: Request,
    @Param('uuid') uuid: string,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
  ) {
    return this.usuariosService.update(
      this.toAuthenticatedUser(req),
      uuid,
      updateUsuarioDto,
    );
  }

  @Patch(':uuid/activo')
  toggleActivo(
    @Req() req: Request,
    @Param('uuid') uuid: string,
    @Body() toggleActivoDto: ToggleActivoDto,
  ) {
    return this.usuariosService.toggleActivo(
      this.toAuthenticatedUser(req),
      uuid,
      toggleActivoDto.activo,
    );
  }

  private toAuthenticatedUser(req: Request): AuthenticatedUser {
    const u = (req as unknown as { user: AuthenticatedUser }).user;
    return {
      userId: u.userId,
      email: u.email,
      rol: u.rol,
      rol_nombre: u.rol_nombre,
    };
  }
}
