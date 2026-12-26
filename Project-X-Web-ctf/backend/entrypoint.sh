#!/bin/sh
set -e

echo "⏳ Waiting for the database..."
node prisma/waitForDb.js

echo "🚀 Running Prisma migrations..."
npx prisma migrate deploy

echo "🌱 Checking admin account..."
node prisma/seed.js

echo "🚀 Starting backend server..."
exec node server.js
