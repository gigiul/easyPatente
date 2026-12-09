"""Read-only validation of the explicitly authorized Dev instance upgrade."""
from datetime import datetime, timezone
import hashlib
import json

from align_migrations_20261208 import ROOT, APP, dev_query, prod_query, write_json, SCHEMA_SQL

BACKUP = ROOT / '_local_backups/dev-instance-upgrade-20261208'
REPORT = APP / 'doc/releases/alignment-20261208'
PACKAGE = ROOT / 'easyPatenteRagPipeline/data/rag-quiz-exam-20261208'


def main():
    versions_sql = "select current_setting('server_version') postgres,(select extversion from pg_extension where extname='vector')vector,(select default_version from pg_available_extensions where name='vector')vector_default;"
    versions = dev_query(versions_sql)[0]
    before = json.loads((BACKUP / 'data_before.json').read_text())
    after = dev_query((BACKUP / 'check_data.sql').read_text())[0]['metrics']
    write_json(BACKUP / 'data_after.json', after)
    old = {r['relation']: r for r in before}
    current = {r['relation']: r for r in after}
    changes = {name: {'before_count': old[name]['count'], 'after_count': current[name]['count'],
                       'before_hash': old[name]['hash'], 'after_hash': current[name]['hash']}
               for name in old if old[name] != current[name]}
    schema = dev_query(SCHEMA_SQL)[0]['schema']
    normalized_before = BACKUP / 'schema_before_normalized.json'
    schema_before = json.loads((normalized_before if normalized_before.exists() else BACKUP / 'schema_before.json').read_text())
    schema_changes = [k for k in schema if schema[k] != schema_before[k]]
    write_json(BACKUP / 'schema_after.json', schema)
    config = dev_query((BACKUP / 'check_config.sql').read_text())[0]
    config_before = json.loads((BACKUP / 'config_before.json').read_text())
    write_json(BACKUP / 'config_after.json', config)
    cases = json.loads((PACKAGE / 'retrieval_before.json').read_text())
    expected = {c['id']: c for c in json.loads((PACKAGE / 'retrieval_comparison.json').read_text())['cases']}
    inputs = [{'id': c['id'], 'embedding': c['embedding']} for c in cases]
    payload = json.dumps(inputs, separators=(',', ':'))
    query = """with q as(select value from jsonb_array_elements($queries$PAYLOAD$queries$::jsonb))
select jsonb_agg(jsonb_build_object('id',value->>'id','hits',(
 select jsonb_agg(jsonb_build_object('chunk_id',r.chunk_id,'similarity',r.similarity))
 from public.match_manual_chunks((value->'embedding')::text::vector,5,'it')r)))results from q;""".replace('PAYLOAD', payload)
    retrieval = dev_query(query)[0]['results']
    for case in retrieval:
        case['passed'] = [h['chunk_id'] for h in case['hits']] == [h['chunk_id'] for h in expected[case['id']]['dev_hits']]
    write_json(REPORT / 'post_upgrade_retrieval.json', retrieval)
    prod_versions = prod_query(versions_sql)[0]
    prod_schema = prod_query(SCHEMA_SQL)[0]['schema']
    result = {'status': 'verified' if not changes and not schema_changes and config == config_before and all(c['passed'] for c in retrieval) else 'needs_review',
              'checked_at': datetime.now(timezone.utc).isoformat(), 'dev_versions': versions, 'prod_versions': prod_versions,
              'data_tables_compared': len(before), 'data_changes': changes, 'schema_changes': schema_changes,
              'config_preserved': config == config_before, 'cron_jobs_preserved': config['jobs'] == config_before['jobs'],
              'dev_prod_application_schema_identical': schema == prod_schema,
              'dev_prod_pgvector_equal': versions['vector'] == prod_versions['vector'],
              'retrieval_passed': sum(c['passed'] for c in retrieval), 'retrieval_total': len(retrieval),
              'application_schema_sha256': hashlib.sha256(json.dumps(schema, sort_keys=True).encode()).hexdigest(),
              'prod_modified': False}
    if normalized_before.exists():
        result['acl_catalog_normalization'] = json.loads((REPORT / 'acl_normalization.json').read_text())
    write_json(REPORT / 'dev_instance_upgrade_verification.json', result)
    print(result)
    assert result['status'] == 'verified', 'Review post-upgrade changes before declaring completion'
    assert result['dev_prod_pgvector_equal'], 'Dev upgrade completed, but extension versions differ'
    assert result['dev_prod_application_schema_identical'], 'Application schemas differ after upgrade'


if __name__ == '__main__':
    main()
