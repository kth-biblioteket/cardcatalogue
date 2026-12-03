#!/bin/sh
set -e

# Applies any migrations that haven't been applied to this database yet.
# Safe to run on every container start/restart. It is a no-op once the
# database is already up to date.
npx prisma migrate deploy

exec npx next start -p "${PORT:-3000}"
