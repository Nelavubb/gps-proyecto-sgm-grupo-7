/*
  Warnings:

  - You are about to drop the column `tipo_archivo` on the `evidencia` table. All the data in the column will be lost.
  - You are about to drop the column `id_categoria_incidente` on the `ticket` table. All the data in the column will be lost.
  - You are about to drop the `categoria_incidente` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `tipo_evidencia` to the `evidencia` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TipoEvidencia" AS ENUM ('IMAGEN', 'VIDEO', 'DOCUMENTO');

-- DropForeignKey
ALTER TABLE "ticket" DROP CONSTRAINT "ticket_id_categoria_incidente_fkey";

-- AlterTable
ALTER TABLE "evidencia" DROP COLUMN "tipo_archivo",
ADD COLUMN     "tipo_evidencia" "TipoEvidencia" NOT NULL;

-- AlterTable
ALTER TABLE "ticket" DROP COLUMN "id_categoria_incidente";

-- DropTable
DROP TABLE "categoria_incidente";

-- CreateTable
CREATE TABLE "categoria" (
    "id_categoria" SERIAL NOT NULL,
    "uuid_categoria" VARCHAR(36) NOT NULL,
    "nombre_categoria" VARCHAR(100) NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id_categoria")
);

-- CreateTable
CREATE TABLE "categorias_usuario" (
    "id_categorias_usuario" SERIAL NOT NULL,
    "uuid_categorias_usuario" VARCHAR(36) NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "id_usuario" INTEGER NOT NULL,

    CONSTRAINT "categorias_usuario_pkey" PRIMARY KEY ("id_categorias_usuario")
);

-- CreateTable
CREATE TABLE "categorias_ticket" (
    "id_categorias_ticket" SERIAL NOT NULL,
    "uuid_categorias_ticket" VARCHAR(36) NOT NULL,
    "id_categoria" INTEGER NOT NULL,
    "id_ticket" INTEGER NOT NULL,

    CONSTRAINT "categorias_ticket_pkey" PRIMARY KEY ("id_categorias_ticket")
);

-- CreateIndex
CREATE UNIQUE INDEX "categoria_uuid_categoria_key" ON "categoria"("uuid_categoria");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_nombre_categoria_key" ON "categoria"("nombre_categoria");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_usuario_uuid_categorias_usuario_key" ON "categorias_usuario"("uuid_categorias_usuario");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_usuario_id_usuario_id_categoria_key" ON "categorias_usuario"("id_usuario", "id_categoria");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_ticket_uuid_categorias_ticket_key" ON "categorias_ticket"("uuid_categorias_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_ticket_id_categoria_id_ticket_key" ON "categorias_ticket"("id_categoria", "id_ticket");

-- AddForeignKey
ALTER TABLE "categorias_usuario" ADD CONSTRAINT "categorias_usuario_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categorias_usuario" ADD CONSTRAINT "categorias_usuario_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categorias_ticket" ADD CONSTRAINT "categorias_ticket_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categoria"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categorias_ticket" ADD CONSTRAINT "categorias_ticket_id_ticket_fkey" FOREIGN KEY ("id_ticket") REFERENCES "ticket"("id_ticket") ON DELETE RESTRICT ON UPDATE CASCADE;
