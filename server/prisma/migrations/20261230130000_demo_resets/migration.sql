-- CreateTable
CREATE TABLE "DemoResets" (
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemoResets_pkey" PRIMARY KEY ("day")
);
