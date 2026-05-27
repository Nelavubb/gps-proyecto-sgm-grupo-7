-- CreateEnum
CREATE TYPE "estado_ticket" AS ENUM ('Pendiente', 'Asignado', 'EnProceso', 'Finalizado');

-- CreateEnum
CREATE TYPE "prioridad_ticket" AS ENUM ('Baja', 'Media', 'Alta', 'Critica');

-- CreateEnum
CREATE TYPE "tipo_falla" AS ENUM ('Electrica', 'Estructural', 'Sanitaria', 'Otro');

-- CreateEnum
CREATE TYPE "tipo_archivo" AS ENUM ('Imagen', 'Video', 'Documento');

-- CreateEnum
CREATE TYPE "nivel_criticidad" AS ENUM ('Media', 'Alta', 'Critica');

-- CreateTable
CREATE TABLE "rol" (
    "id_rol" SERIAL NOT NULL,
    "nombre_rol" VARCHAR(30) NOT NULL,
    "descripcion" TEXT,

    CONSTRAINT "rol_pkey" PRIMARY KEY ("id_rol")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id_usuario" SERIAL NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "apellido" VARCHAR(80) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "telefono" VARCHAR(20),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_rol" INTEGER NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "ticket" (
    "id_ticket" SERIAL NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "estado" "estado_ticket" NOT NULL DEFAULT 'Pendiente',
    "prioridad" "prioridad_ticket" NOT NULL,
    "tipo_falla" "tipo_falla" NOT NULL,
    "modo_emergencia" BOOLEAN NOT NULL DEFAULT false,
    "latitud" DECIMAL(9,6),
    "longitud" DECIMAL(9,6),
    "ubicacion_texto" VARCHAR(255),
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    "fecha_cierre" TIMESTAMP(3),
    "id_reportante" INTEGER NOT NULL,
    "id_administrador" INTEGER,
    "id_tecnico" INTEGER,

    CONSTRAINT "ticket_pkey" PRIMARY KEY ("id_ticket")
);

-- CreateTable
CREATE TABLE "evidencia" (
    "id_evidencia" SERIAL NOT NULL,
    "url_archivo" VARCHAR(500) NOT NULL,
    "tipo_archivo" VARCHAR(20) NOT NULL,
    "nombre_archivo" VARCHAR(255) NOT NULL,
    "fecha_subida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,

    CONSTRAINT "evidencia_pkey" PRIMARY KEY ("id_evidencia")
);

-- CreateTable
CREATE TABLE "asignacion" (
    "id_asignacion" SERIAL NOT NULL,
    "fecha_asignacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notas" TEXT,
    "id_ticket" INTEGER NOT NULL,
    "id_tecnico" INTEGER NOT NULL,
    "id_administrador" INTEGER NOT NULL,

    CONSTRAINT "asignacion_pkey" PRIMARY KEY ("id_asignacion")
);

-- CreateTable
CREATE TABLE "historial_estado" (
    "id_historial" SERIAL NOT NULL,
    "estado_anterior" "estado_ticket" NOT NULL,
    "estado_nuevo" "estado_ticket" NOT NULL,
    "comentario" TEXT,
    "fecha_cambio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,

    CONSTRAINT "historial_estado_pkey" PRIMARY KEY ("id_historial")
);

-- CreateTable
CREATE TABLE "validacion_cierre" (
    "id_validacion" SERIAL NOT NULL,
    "aprobado_reportante" BOOLEAN NOT NULL DEFAULT false,
    "aprobado_admin" BOOLEAN NOT NULL DEFAULT false,
    "comentario_reportante" TEXT,
    "comentario_admin" TEXT,
    "fecha_validacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_ticket" INTEGER NOT NULL,
    "id_reportante" INTEGER NOT NULL,
    "id_administrador" INTEGER NOT NULL,

    CONSTRAINT "validacion_cierre_pkey" PRIMARY KEY ("id_validacion")
);

-- CreateTable
CREATE TABLE "alerta_emergencia" (
    "id_alerta" SERIAL NOT NULL,
    "mensaje" TEXT NOT NULL,
    "nivel_criticidad" "nivel_criticidad" NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "fecha_emision" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_resolucion" TIMESTAMP(3),
    "id_ticket" INTEGER NOT NULL,
    "id_administrador" INTEGER NOT NULL,

    CONSTRAINT "alerta_emergencia_pkey" PRIMARY KEY ("id_alerta")
);

-- CreateTable
CREATE TABLE "metrica" (
    "id_metrica" SERIAL NOT NULL,
    "tipo_metrica" VARCHAR(80) NOT NULL,
    "valor" DECIMAL(10,4) NOT NULL,
    "unidad" VARCHAR(30),
    "periodo" VARCHAR(20) NOT NULL,
    "fecha_calculo" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metrica_pkey" PRIMARY KEY ("id_metrica")
);

-- CreateIndex
CREATE UNIQUE INDEX "rol_nombre_rol_key" ON "rol"("nombre_rol");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "validacion_cierre_id_ticket_key" ON "validacion_cierre"("id_ticket");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_id_rol_fkey" FOREIGN KEY ("id_rol") REFERENCES "rol"("id_rol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_reportante_fkey" FOREIGN KEY ("id_reportante") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_administrador_fkey" FOREIGN KEY ("id_administrador") REFERENCES "usuario"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_tecnico_fkey" FOREIGN KEY ("id_tecnico") REFERENCES "usuario"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignacion" ADD CONSTRAINT "asignacion_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignacion" ADD CONSTRAINT "asignacion_id_tecnico_fkey" FOREIGN KEY ("id_tecnico") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignacion" ADD CONSTRAINT "asignacion_id_administrador_fkey" FOREIGN KEY ("id_administrador") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_estado" ADD CONSTRAINT "historial_estado_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_estado" ADD CONSTRAINT "historial_estado_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validacion_cierre" ADD CONSTRAINT "validacion_cierre_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validacion_cierre" ADD CONSTRAINT "validacion_cierre_id_reportante_fkey" FOREIGN KEY ("id_reportante") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validacion_cierre" ADD CONSTRAINT "validacion_cierre_id_administrador_fkey" FOREIGN KEY ("id_administrador") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_emergencia" ADD CONSTRAINT "alerta_emergencia_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_emergencia" ADD CONSTRAINT "alerta_emergencia_id_administrador_fkey" FOREIGN KEY ("id_administrador") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;
