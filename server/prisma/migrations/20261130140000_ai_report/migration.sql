-- AlterTable
ALTER TABLE "Result" ADD COLUMN     "aiGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "aiModel" TEXT,
ADD COLUMN     "aiReport" JSONB;

