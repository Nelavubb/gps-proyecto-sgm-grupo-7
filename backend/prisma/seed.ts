import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = 'Demo1234!Demo';

const DEMO_ROLES = [
  {
    nombre_rol: 'USUARIO',
    descripcion_rol: 'Usuario final que reporta fallas',
  },
  {
    nombre_rol: 'TECNICO',
    descripcion_rol: 'Personal técnico que resuelve tickets',
  },
  { nombre_rol: 'ADMIN', descripcion_rol: 'Administrador que gestiona flujos' },
  {
    nombre_rol: 'SUPERADMIN',
    descripcion_rol: 'Super administrador con control total',
  },
];

const DEMO_USERS = [
  {
    nombre: 'Carlos',
    apellido: 'Mendoza',
    email: 'usuario@sgm.corp',
    roleName: 'USUARIO',
  },
  {
    nombre: 'Luis',
    apellido: 'Ramírez',
    email: 'tecnico@sgm.corp',
    roleName: 'TECNICO',
    categorias: ['estructural'],
  },
  {
    nombre: 'Ana',
    apellido: 'Torres',
    email: 'admin@sgm.corp',
    roleName: 'ADMIN',
    categorias: [],
  },
  {
    nombre: 'Super',
    apellido: 'Admin',
    email: 'superadmin@sgm.corp',
    roleName: 'SUPERADMIN',
  },
];

const ESTADOS_TICKET = [
  { nombre_estado: 'Pendiente', es_estado_final: false },
  { nombre_estado: 'Asignado', es_estado_final: false },
  { nombre_estado: 'EnProceso', es_estado_final: false },
  { nombre_estado: 'Por_Validar', es_estado_final: false },
  { nombre_estado: 'Finalizado', es_estado_final: true },
];

const PRIORIDADES = [
  { nombre_prioridad: 'Pendiente', tiempo_sla_horas: 0 },
  { nombre_prioridad: 'Baja', tiempo_sla_horas: 72 },
  { nombre_prioridad: 'Media', tiempo_sla_horas: 24 },
  { nombre_prioridad: 'Alta', tiempo_sla_horas: 8 },
  { nombre_prioridad: 'Critica', tiempo_sla_horas: 2 },
];

// Catálogo único de categorías — se usa tanto para clasificar tickets
// (tipo de falla) como para etiquetar técnicos (lo que sabe resolver).
const CATEGORIAS = [
  {
    nombre_categoria: 'eléctrica',
    descripcion: 'Fallas eléctricas y de iluminación',
  },
  {
    nombre_categoria: 'hidráulica',
    descripcion: 'Fugas y obstrucciones de agua',
  },
  { nombre_categoria: 'estructural', descripcion: 'Paredes, techos y pisos' },
  {
    nombre_categoria: 'climatización',
    descripcion: 'Aires acondicionados y ventilación',
  },
  { nombre_categoria: 'redes', descripcion: 'Conectividad y cableado de red' },
];

const UBICACIONES = [
  { nombre: 'Edificio Central' },
  { nombre: 'Edificio Norte' },
  { nombre: 'Taller de Mantención' },
  { nombre: 'Bodega General' },
];

async function main() {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const rol of DEMO_ROLES) {
    await prisma.rol.upsert({
      where: { nombre_rol: rol.nombre_rol },
      update: {},
      create: rol,
    });
  }
  console.log('✓ Roles creados');

  for (const userData of DEMO_USERS) {
    const role = await prisma.rol.findUnique({
      where: { nombre_rol: userData.roleName },
    });
    if (!role) continue;

    const createdUser = await prisma.usuario.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        nombre: userData.nombre,
        apellido: userData.apellido,
        email: userData.email,
        password_hash: hashedPassword,
        id_rol: role.id_rol,
        email_verificado: true,
      },
    });

    if (userData.categorias && userData.categorias.length > 0) {
      for (const catName of userData.categorias) {
        const cat = await prisma.categoria.findUnique({
          where: { nombre_categoria: catName },
        });
        if (cat) {
          await prisma.categoriasUsuario.upsert({
            where: {
              id_categoria_id_usuario: {
                id_usuario: createdUser.id_usuario,
                id_categoria: cat.id_categoria,
              },
            },
            update: {},
            create: {
              id_usuario: createdUser.id_usuario,
              id_categoria: cat.id_categoria,
            },
          });
        }
      }
    }
    console.log(`✓ ${userData.roleName}: ${userData.email}`);
  }

  for (const estado of ESTADOS_TICKET) {
    await prisma.estadoTicket.upsert({
      where: { nombre_estado: estado.nombre_estado },
      update: {},
      create: estado,
    });
  }
  console.log('✓ Estados de ticket creados');

  for (const prioridad of PRIORIDADES) {
    await prisma.prioridadTicket.upsert({
      where: { nombre_prioridad: prioridad.nombre_prioridad },
      update: {},
      create: prioridad,
    });
  }
  console.log('✓ Prioridades creadas');

  for (const cat of CATEGORIAS) {
    await prisma.categoria.upsert({
      where: { nombre_categoria: cat.nombre_categoria },
      update: {},
      create: cat,
    });
  }
  console.log('✓ Categorías creadas');

  for (const ubicacion of UBICACIONES) {
    await prisma.ubicacion.upsert({
      where: { nombre: ubicacion.nombre },
      update: {},
      create: ubicacion,
    });
  }
  console.log('✓ Ubicaciones creadas');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
