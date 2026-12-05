#!/usr/bin/env bash
# Validate the Supabase migrations against a local PostgreSQL.
#
#   PGURL=postgres://postgres@127.0.0.1:54329/postgres scripts/db-validate.sh
#
# Creates a throwaway database, loads the auth shim, applies every migration
# in order, runs the RLS assertions, and drops the database again. Exit code
# is non-zero on the first failure. No Docker, no Supabase CLI required.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGURL="${PGURL:-postgres://postgres@127.0.0.1:54329/postgres}"
DBNAME="vigil_validate_$$"
KEEP="${KEEP_DB:-}"

admin() { psql "$PGURL" -v ON_ERROR_STOP=1 -qAt "$@"; }
target() { psql "${PGURL%/*}/$DBNAME" -v ON_ERROR_STOP=1 -q "$@"; }

cleanup() {
  if [ -z "$KEEP" ]; then
    admin -c "drop database if exists $DBNAME" >/dev/null 2>&1 || true
  else
    echo "kept database $DBNAME"
  fi
}
trap cleanup EXIT

admin -c "create database $DBNAME" >/dev/null
echo "▸ auth shim"
target -f "$ROOT/supabase/test/auth-shim.sql"
if [ "${BOOKING_EXISTING_EXTENSION_SCHEMA:-}" = "public" ]; then
  target -c "create extension btree_gist with schema public"
fi

for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "▸ $(basename "$f")"
  target -1 -f "$f"
done

echo "▸ rls assertions"
target -f "$ROOT/supabase/test/rls.test.sql"
target -f "$ROOT/supabase/test/domain-engine.test.sql"
echo "▸ account access and purchase ownership assertions"
target -f "$ROOT/supabase/test/account-access.test.sql"
target -f "$ROOT/supabase/test/domain-tax.test.sql"
target -f "$ROOT/supabase/test/domain-reserve.test.sql"

echo "▸ shared contact assertions"
target -f "$ROOT/supabase/test/contact.test.sql"

echo "▸ contact automation assertions"
target -f "$ROOT/supabase/test/contact-automation.test.sql"

echo "▸ website blog assertions"
target -f "$ROOT/supabase/test/blog.test.sql"

echo "▸ website blog image assertions"
target -f "$ROOT/supabase/test/blog-images.test.sql"

echo "▸ content hub assertions"
target -f "$ROOT/supabase/test/content-hub.test.sql"
target -f "$ROOT/supabase/test/products-brand.test.sql"
target -f "$ROOT/supabase/test/workspace-products.test.sql"

echo "▸ domain handoff assertions"
target -f "$ROOT/supabase/test/domain-handoff.test.sql"

echo "▸ domain readiness notification assertions"
target -f "$ROOT/supabase/test/domain-readiness.test.sql"
target -f "$ROOT/supabase/test/domain-launch-handoff.test.sql"

echo "▸ admin domain management assertions"
target -f "$ROOT/supabase/test/admin-domain-setup.test.sql"

echo "▸ Gmail connection assertions"
target -f "$ROOT/supabase/test/gmail.test.sql"
echo "▸ website measurement assertions"
target -f "$ROOT/supabase/test/measurements.test.sql"
echo "▸ native booking assertions"
target -f "$ROOT/supabase/test/bookings.test.sql"
echo "▸ restaurant reservation assertions"
target -f "$ROOT/supabase/test/restaurant-reservations.test.sql"
echo "▸ booking calendar sync assertions"
target -f "$ROOT/supabase/test/booking-calendar.test.sql"
echo "▸ competing booking transactions"
python3 "$ROOT/supabase/test/bookings-concurrency.py" "${PGURL%/*}/$DBNAME"
echo "▸ competing account provisioning transactions"
python3 "$ROOT/supabase/test/account-concurrency.py" "${PGURL%/*}/$DBNAME"
echo "✓ migrations and RLS assertions passed"
