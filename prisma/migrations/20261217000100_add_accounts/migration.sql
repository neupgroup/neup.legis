CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "display_name" TEXT,
    "display_image" TEXT,
    "type" TEXT NOT NULL,
    "neupid" TEXT,
    "details" JSONB,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "accounts_neupid_key" ON "accounts"("neupid");
