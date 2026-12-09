"""Explicit, backed-up reconciliation of the reviewed 8 December release.

Run prepare, test-prod, apply-prod, verify as separate phases. SQL errors and
ambiguous write failures stop the process; DDL writes are never blindly retried.
Operational rows are compared inside each atomic migration transaction.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

APP = Path(__file__).resolve().parents[2]
ROOT = APP.parent
BACKUP = ROOT / '_local_backups/alignment-20261208'
REPORT = APP / 'doc/releases/alignment-20261208'
sys.path.insert(0, str(ROOT / 'easyPatenteRagPipeline/data/rag-quiz-exam-20261208'))
from corpus_io import dev_query, write_json

DEV = 'mvkxafzywzuohnbqjqmo'
PROD = 'pydwxyxvnkytelbapbsk'
PROD_WORKDIR = ROOT / '_local_backups/rag-20261208/prod-readonly'
SCHEMA_SQL = (APP / 'scripts/ops/alignment_schema.sql').read_text()


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def prod_query(sql):
    assert (PROD_WORKDIR / 'supabase/.temp/project-ref').read_text().strip() == PROD
    with tempfile.NamedTemporaryFile(mode='w', suffix='.sql', dir=BACKUP, delete=False) as handle:
        handle.write(sql)
        path = Path(handle.name)
    try:
        result = subprocess.run(['supabase', 'db', 'query', '--linked', '-f', str(path), '-o', 'json'],
                                cwd=PROD_WORKDIR, capture_output=True, text=True)
        if result.returncode:
            diagnostic = re.sub(r'postgres(?:ql)?://[^\s]+', '[connection redacted]', result.stderr)
            (BACKUP / 'last_sql_error.private.txt').write_text(diagnostic)
            raise RuntimeError('Prod query failed; inspect the private diagnostic; do not retry an ambiguous write')
        return json.loads(result.stdout)['rows']
    finally:
        path.unlink(missing_ok=True)


def normalize(sql):
    return re.sub(r'\s+', '', re.sub(r'/\*.*?\*/|--[^\n]*', '', sql, flags=re.S)).rstrip(';')


def prepare():
    pre = json.loads((BACKUP / 'preflight.json').read_text())
    existing = {m['version'] for m in pre['prod']['migrations']}
    missing = [m for m in pre['dev']['migrations'] if m['version'] not in existing]
    assert len(missing) == 10
    sources = []
    for migration in missing:
        path = next((APP / 'supabase/migrations').glob(migration['version'] + '_*'))
        text = path.read_text()
        assert all(normalize(s) in normalize(text) for s in migration['statements'])
        sources.append({'file': path.name, 'version': migration['version'], 'sha256': sha(text)})
    payload = '\n\n'.join((APP / 'supabase/migrations' / s['file']).read_text() for s in sources)
    flags = pre['dev']['flags']
    assert next(f for f in flags if f['name'] == 'premium_checkout')['is_active'] is False
    values = ','.join("('" + f['name'] + "'," + str(f['is_active']).lower() + ')' for f in flags)
    payload += '\ninsert into public.feature_flags(name,is_active) values ' + values + ' on conflict(name) do update set is_active=excluded.is_active;\n'
    protected = (BACKUP / 'protected.sql').read_text().strip().removesuffix(';')
    assertion = """
DO $preserve$
DECLARE actual jsonb;
BEGIN
 SELECT metrics INTO actual FROM (PROTECTED_SQL) p;
 IF actual IS DISTINCT FROM (SELECT metrics FROM alignment_saved_data) THEN
  RAISE EXCEPTION 'Existing operational/content rows changed; migration transaction aborted';
 END IF;
 IF has_function_privilege('anon','public.product_dashboard(integer,text,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.reset_device_association(uuid)','EXECUTE')
 OR has_function_privilege('authenticated','public.issue_voice_ticket(uuid,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.billing_command(text,uuid,jsonb)','EXECUTE')
 OR has_schema_privilege('authenticated','billing_private','USAGE')
 OR has_column_privilege('authenticated','public.profiles','is_premium','UPDATE') THEN
  RAISE EXCEPTION 'Access control regression';
 END IF;
 IF (SELECT extversion FROM pg_extension WHERE extname='vector') IS DISTINCT FROM '0.8.2' THEN
  RAISE EXCEPTION 'Unexpected pgvector version';
 END IF;
END $preserve$;
""".replace('PROTECTED_SQL', protected)
    transaction = 'BEGIN ISOLATION LEVEL REPEATABLE READ;\nSET LOCAL lock_timeout=\'10s\';\n'
    transaction += 'CREATE TEMP TABLE alignment_saved_data ON COMMIT DROP AS ' + protected + ';\n'
    transaction += payload + assertion
    # Return the staged schema for comparison, then undo every DDL/data change in test-prod.
    transaction += SCHEMA_SQL
    (BACKUP / 'apply.sql').write_text(transaction + '\nCOMMIT;\n')
    (BACKUP / 'test.sql').write_text(transaction + '\nROLLBACK;\n')
    write_json(REPORT / 'source_manifest.json', {'sources': sources, 'transaction_sha256': sha(transaction),
        'dev_flags': flags, 'backup_directory': str(BACKUP), 'private_backups_versioned': False})
    print('Prepared 10 missing migrations and aligned feature flags; Premium sales remain disabled')


def schema_diff(dev, prod):
    return {k: {'dev_count': len(dev[k]), 'prod_count': len(prod[k])} for k in dev if dev[k] != prod[k]}


def test_prod():
    before = prod_query(SCHEMA_SQL)[0]['schema']
    rows = prod_query((BACKUP / 'test.sql').read_text())
    staged = rows[0]['schema']
    expected = json.loads((BACKUP / 'dev_schema_before.json').read_text())
    differences = schema_diff(expected, staged)
    write_json(BACKUP / 'staged_schema.json', staged)
    write_json(REPORT / 'dry_run.json', {'rolled_back': True, 'schema_differences': differences,
        'access_controls': 'pass', 'existing_operational_and_content_rows': 'unchanged',
        'sql_sha256': sha((BACKUP / 'apply.sql').read_text())})
    assert prod_query(SCHEMA_SQL)[0]['schema'] == before, 'DDL rollback did not preserve initial schema'
    if differences:
        raise RuntimeError('Staged schema differs from Dev; inspect private schema backup and dry_run.json')
    print('PASS: all migrations tested in rolled-back Prod transaction; schema matches Dev; rows preserved')


def apply_prod():
    evidence = json.loads((REPORT / 'dry_run.json').read_text())
    sql = (BACKUP / 'apply.sql').read_text()
    assert evidence['rolled_back'] and not evidence['schema_differences'] and evidence['sql_sha256'] == sha(sql)
    manifest = json.loads((REPORT / 'source_manifest.json').read_text())
    for source in manifest['sources']:
        assert sha((APP / 'supabase/migrations' / source['file']).read_text()) == source['sha256']
    prod_query(sql)
    write_json(REPORT / 'applied.json', {'applied_at': datetime.now(timezone.utc).isoformat(),
        'sql_sha256': sha(sql), 'data_preservation_assertions': 'pass', 'migration_history': 'pending_registration'})
    for source in manifest['sources']:
        target = PROD_WORKDIR / 'supabase/migrations' / source['file']
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(APP / 'supabase/migrations' / source['file'], target)
    result = subprocess.run(['supabase', 'migration', 'repair', '--linked', '--status', 'applied'] +
        [s['version'] for s in manifest['sources']], cwd=PROD_WORKDIR, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError('Schema committed; register only the reviewed versions before proceeding')
    write_json(REPORT / 'applied.json', {'applied_at': datetime.now(timezone.utc).isoformat(),
        'sql_sha256': sha(sql), 'data_preservation_assertions': 'pass', 'migration_history': 'registered'})
    print('Applied and registered reviewed migrations in Prod')


def verify():
    dev = dev_query(SCHEMA_SQL)[0]['schema']
    prod = prod_query(SCHEMA_SQL)[0]['schema']
    versions_sql = "select jsonb_agg(jsonb_build_object('version',version,'name',name)order by version) migrations from supabase_migrations.schema_migrations;"
    dv = dev_query(versions_sql)[0]['migrations']
    pv = prod_query(versions_sql)[0]['migrations']
    differences = schema_diff(dev, prod)
    result = {'checked_at': datetime.now(timezone.utc).isoformat(), 'schema_differences': differences,
        'migration_history_identical': dv == pv, 'migration_count_dev': len(dv), 'migration_count_prod': len(pv),
        'dev_schema_sha256': sha(json.dumps(dev, sort_keys=True)), 'prod_schema_sha256': sha(json.dumps(prod, sort_keys=True)),
        'scope': 'Application SQL schemas, functions, grants, RLS, triggers, indexes and migration versions; operational records remain environment-specific',
        'acl_comparison': 'NULL owner-only table/schema ACLs expand through acldefault; equivalent implicit and explicit owner grants compare equally'}
    write_json(REPORT / 'verification.json', result)
    write_json(BACKUP / 'prod_schema_after.json', prod)
    assert not differences and dv == pv, result
    print(result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('phase', choices=['prepare','test-prod','apply-prod','verify'])
    args = parser.parse_args()
    REPORT.mkdir(parents=True, exist_ok=True)
    globals()[args.phase.replace('-', '_')]()
