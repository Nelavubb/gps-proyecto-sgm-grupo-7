-- CreateTable
CREATE TABLE "especialidad" (
    "id_especialidad" SERIAL NOT NULL,
    "uuid_especialidad" VARCHAR(36) NOT NULL,
    "nombre_especialidad" VARCHAR(80) NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "especialidad_pkey" PRIMARY KEY ("id_especialidad")
);

-- CreateTable
CREATE TABLE "usuario_especialidad" (
    "id_usuario" INTEGER NOT NULL,
    "id_especialidad" INTEGER NOT NULL,

    CONSTRAINT "usuario_especialidad_pkey" PRIMARY KEY ("id_usuario","id_especialidad")
);

-- CreateIndex
CREATE UNIQUE INDEX "especialidad_uuid_especialidad_key" ON "especialidad"("uuid_especialidad");

-- CreateIndex
CREATE UNIQUE INDEX "especialidad_nombre_especialidad_key" ON "especialidad"("nombre_especialidad");

-- AddForeignKey
ALTER TABLE "usuario_especialidad" ADD CONSTRAINT "usuario_especialidad_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario_especialidad" ADD CONSTRAINT "usuario_especialidad_id_especialidad_fkey" FOREIGN KEY ("id_especialidad") REFERENCES "especialidad"("id_especialidad") ON DELETE RESTRICT ON UPDATE CASCADE;
