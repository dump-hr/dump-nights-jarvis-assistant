-- @param {String} $1:embedding
-- @param {Int} $2:limit
SELECT "id", "obsidianPath", ("embedding" <=> $1::text::vector) AS "distance"
FROM "Document"
WHERE "embedding" IS NOT NULL
ORDER BY "distance"
LIMIT $2
