#!/usr/bin/env bash
# דורש Postgres ריק ב-DATABASE_URL. לא להריץ על הפרויקט האמיתי.
set -euo pipefail; cd "$(dirname "$0")/.."
for f in tests/stub.sql migrations/*.sql setup.sql tests/rls.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -o /dev/null -f "$f"; done; echo "בדיקות ההרשאות עברו"
