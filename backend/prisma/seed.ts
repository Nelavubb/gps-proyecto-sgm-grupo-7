import { PrismaClient } from '.prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = 'Demo1234!Demo';

const DEMO_USERS = [
  { nombre: 'Carlos', apellido: 'Mendoza', email: 'usuario@sgm.corp', roleName: 'USUARIO' },
  { nombre: 'Luis', apellido: 'Ramírez', email: 'tecnico@sgm.corp', roleName: 'TECNICO' },
  { nombre: 'Ana', apellido: 'Torres', email: 'admin@sgm.corp', roleName: 'ADMIN' },
  { nombre: 'María', apellido: 'González', email: 'gerencia@sgm.corp', roleName: 'GERENCIA' },
];

async function main() {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const userData of DEMO_USERS) {
    const role = await prisma.rol.upsert({
      where: { nombre_rol: userData.roleName },
      update: {},
      create: { nombre_rol: userData.roleName },
    });

    await prisma.usuario.upsert({
      where: { email: userData.email },
      update: {},
      create: {
        nombre: userData.nombre,
        apellido: userData.apellido,
        email: userData.email,
        password_hash: hashedPassword,
        id_rol: role.id_rol,
      },
    });

    console.log(`✓ ${userData.roleName}: ${userData.email}`);
  }
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
