-- @param {String} $1:obsidianPath
-- @param {String} $2:embedding
INSERT INTO "Document" ("id", "obsidianPath", "embedding", "updatedAt")
VALUES (gen_random_uuid()::text, $1, $2::text::vector, now())
ON CONFLICT ("obsidianPath") DO UPDATE
SET "embedding" = EXCLUDED."embedding",
    "updatedAt" = now()
RETURNING "id"
