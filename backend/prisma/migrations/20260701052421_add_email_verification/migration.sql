-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "codigo_verificacion" VARCHAR(6),
ADD COLUMN     "codigo_verificacion_expira" TIMESTAMP(3),
ADD COLUMN     "email_verificado" BOOLEAN NOT NULL DEFAULT false;
