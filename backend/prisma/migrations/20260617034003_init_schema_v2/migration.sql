-- CreateTable
CREATE TABLE "rol" (
    "id_rol" SERIAL NOT NULL,
    "nombre_rol" VARCHAR(30) NOT NULL,
    "descripcion_rol" TEXT,

    CONSTRAINT "rol_pkey" PRIMARY KEY ("id_rol")
);

-- CreateTable
CREATE TABLE "estado_ticket" (
    "id_estado" SERIAL NOT NULL,
    "nombre_estado" VARCHAR(50) NOT NULL,
    "es_estado_final" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "estado_ticket_pkey" PRIMARY KEY ("id_estado")
);

-- CreateTable
CREATE TABLE "prioridad_ticket" (
    "id_prioridad" SERIAL NOT NULL,
    "nombre_prioridad" VARCHAR(50) NOT NULL,
    "tiempo_sla_horas" INTEGER NOT NULL,

    CONSTRAINT "prioridad_ticket_pkey" PRIMARY KEY ("id_prioridad")
);

-- CreateTable
CREATE TABLE "categoria_incidente" (
    "id_categoria_incidente" SERIAL NOT NULL,
    "nombre_categoria" VARCHAR(100) NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categoria_incidente_pkey" PRIMARY KEY ("id_categoria_incidente")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id_usuario" SERIAL NOT NULL,
    "uuid_usuario" VARCHAR(36) NOT NULL,
    "id_rol" INTEGER NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "apellido" VARCHAR(80) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "telefono" VARCHAR(20),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateTable
CREATE TABLE "ticket" (
    "id_ticket" SERIAL NOT NULL,
    "uuid_ticket" VARCHAR(36) NOT NULL,
    "id_estado" INTEGER NOT NULL,
    "id_prioridad" INTEGER NOT NULL,
    "id_categoria_incidente" INTEGER NOT NULL,
    "id_creador" INTEGER NOT NULL,
    "id_administrador" INTEGER,
    "id_tecnico" INTEGER,
    "titulo" VARCHAR(200) NOT NULL,
    "descripcion" TEXT NOT NULL,
    "ubicacion_texto" VARCHAR(255),
    "latitud" DECIMAL(9,6),
    "longitud" DECIMAL(9,6),
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    "fecha_cierre" TIMESTAMP(3),
    "fecha_vencimiento_sla" TIMESTAMP(3),

    CONSTRAINT "ticket_pkey" PRIMARY KEY ("id_ticket")
);

-- CreateTable
CREATE TABLE "evidencia" (
    "id_evidencia" SERIAL NOT NULL,
    "uuid_evidencia" VARCHAR(36) NOT NULL,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "url_archivo" VARCHAR(500) NOT NULL,
    "tipo_archivo" VARCHAR(20) NOT NULL,
    "nombre_archivo" VARCHAR(255) NOT NULL,
    "fecha_subida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidencia_pkey" PRIMARY KEY ("id_evidencia")
);

-- CreateTable
CREATE TABLE "historial_ticket" (
    "id_historial_ticket" SERIAL NOT NULL,
    "uuid_historial_ticket" VARCHAR(36) NOT NULL,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario_accion" INTEGER NOT NULL,
    "accion" VARCHAR(100) NOT NULL,
    "valor_anterior" TEXT,
    "valor_nuevo" TEXT,
    "fecha_cambio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historial_ticket_pkey" PRIMARY KEY ("id_historial_ticket")
);

-- CreateTable
CREATE TABLE "comentario_ticket" (
    "id_comentario_ticket" SERIAL NOT NULL,
    "uuid_comentario_ticket" VARCHAR(36) NOT NULL,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,
    "texto_comentario" TEXT NOT NULL,
    "fecha_comentario" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comentario_ticket_pkey" PRIMARY KEY ("id_comentario_ticket")
);

-- CreateTable
CREATE TABLE "asignacion_ticket" (
    "id_asignacion_ticket" SERIAL NOT NULL,
    "uuid_asignacion_ticket" VARCHAR(36) NOT NULL,
    "id_ticket" INTEGER NOT NULL,
    "id_tecnico" INTEGER NOT NULL,
    "fecha_asignacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado_asignacion" VARCHAR(50) NOT NULL,

    CONSTRAINT "asignacion_ticket_pkey" PRIMARY KEY ("id_asignacion_ticket")
);

-- CreateTable
CREATE TABLE "validacion_cierre" (
    "id_validacion" SERIAL NOT NULL,
    "uuid_validacion_cierre" VARCHAR(36) NOT NULL,
    "id_ticket" INTEGER NOT NULL,
    "id_usuario_validador" INTEGER NOT NULL,
    "es_aprobado" BOOLEAN NOT NULL DEFAULT false,
    "comentario_cierre" TEXT,
    "fecha_validacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "validacion_cierre_pkey" PRIMARY KEY ("id_validacion")
);

-- CreateIndex
CREATE UNIQUE INDEX "rol_nombre_rol_key" ON "rol"("nombre_rol");

-- CreateIndex
CREATE UNIQUE INDEX "estado_ticket_nombre_estado_key" ON "estado_ticket"("nombre_estado");

-- CreateIndex
CREATE UNIQUE INDEX "prioridad_ticket_nombre_prioridad_key" ON "prioridad_ticket"("nombre_prioridad");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_incidente_nombre_categoria_key" ON "categoria_incidente"("nombre_categoria");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_uuid_usuario_key" ON "usuario"("uuid_usuario");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_uuid_ticket_key" ON "ticket"("uuid_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "evidencia_uuid_evidencia_key" ON "evidencia"("uuid_evidencia");

-- CreateIndex
CREATE UNIQUE INDEX "historial_ticket_uuid_historial_ticket_key" ON "historial_ticket"("uuid_historial_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "comentario_ticket_uuid_comentario_ticket_key" ON "comentario_ticket"("uuid_comentario_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "asignacion_ticket_uuid_asignacion_ticket_key" ON "asignacion_ticket"("uuid_asignacion_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "validacion_cierre_uuid_validacion_cierre_key" ON "validacion_cierre"("uuid_validacion_cierre");

-- CreateIndex
CREATE UNIQUE INDEX "validacion_cierre_id_ticket_key" ON "validacion_cierre"("id_ticket");

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_id_rol_fkey" FOREIGN KEY ("id_rol") REFERENCES "rol"("id_rol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_estado_fkey" FOREIGN KEY ("id_estado") REFERENCES "estado_ticket"("id_estado") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_prioridad_fkey" FOREIGN KEY ("id_prioridad") REFERENCES "prioridad_ticket"("id_prioridad") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_categoria_incidente_fkey" FOREIGN KEY ("id_categoria_incidente") REFERENCES "categoria_incidente"("id_categoria_incidente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_creador_fkey" FOREIGN KEY ("id_creador") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_administrador_fkey" FOREIGN KEY ("id_administrador") REFERENCES "usuario"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_id_tecnico_fkey" FOREIGN KEY ("id_tecnico") REFERENCES "usuario"("id_usuario") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_ticket" ADD CONSTRAINT "historial_ticket_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_ticket" ADD CONSTRAINT "historial_ticket_id_usuario_accion_fkey" FOREIGN KEY ("id_usuario_accion") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentario_ticket" ADD CONSTRAINT "comentario_ticket_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentario_ticket" ADD CONSTRAINT "comentario_ticket_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignacion_ticket" ADD CONSTRAINT "asignacion_ticket_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignacion_ticket" ADD CONSTRAINT "asignacion_ticket_id_tecnico_fkey" FOREIGN KEY ("id_tecnico") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validacion_cierre" ADD CONSTRAINT "validacion_cierre_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "validacion_cierre" ADD CONSTRAINT "validacion_cierre_id_usuario_validador_fkey" FOREIGN KEY ("id_usuario_validador") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;
