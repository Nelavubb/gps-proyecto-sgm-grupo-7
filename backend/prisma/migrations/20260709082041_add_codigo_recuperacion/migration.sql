-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "codigo_recuperacion" VARCHAR(6),
ADD COLUMN     "codigo_recuperacion_expira" TIMESTAMP(3);
