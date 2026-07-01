export interface UsuarioResponse {
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  fecha_registro: Date;
  fecha_actualizacion: Date;
  rol: {
    id_rol: number;
    nombre_rol: string;
  };
  especialidades: { uuid: string; nombre: string }[];
}
