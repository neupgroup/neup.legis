ALTER TABLE "templates" ADD COLUMN "slug" TEXT;

UPDATE "templates"
SET "slug" = CONCAT(
  COALESCE(NULLIF(TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER("title"), '[^a-z0-9]+', '-', 'g')), ''), 'template'),
  '-',
  LEFT("id"::TEXT, 8)
);

ALTER TABLE "templates" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "templates_slug_key" ON "templates"("slug");
