ALTER TABLE "templates"
  ADD COLUMN "page_setup" JSONB NOT NULL DEFAULT '{}'::JSONB;
