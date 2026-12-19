-- AlterEnum
ALTER TYPE "ImageType" ADD VALUE 'SPOTIFY';

-- CreateTable
CREATE TABLE "Music" (
    "id" UUID NOT NULL,
    "artist" VARCHAR(255),
    "overview" TEXT,

    CONSTRAINT "Music_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Music" ADD CONSTRAINT "Music_id_fkey" FOREIGN KEY ("id") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;
