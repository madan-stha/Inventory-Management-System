#!/bin/sh
# Container start-up: apply migrations, optionally seed an empty database,
# then hand PID 1 to the API so it receives SIGTERM directly.
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

if [ "$SEED_DATABASE" = "true" ]; then
  node dist-seed/seed.js --if-empty
fi

exec node dist/index.js
