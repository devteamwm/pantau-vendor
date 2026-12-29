#!/usr/bin/env python3
"""Build docs/old-data/seed-production.sql from the exported spreadsheet CSVs."""

import csv
import sys
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / 'docs' / 'old-data'
OUTPUT = DATA_DIR / 'seed-production.sql'

COLUMNS = {
    'users': ['email', 'name', 'role', 'active'],
    'categories': ['id', 'name', 'createdAt'],
    'projects': ['id', 'name', 'comparisonSheetUrl', 'createdAt', 'createdBy', 'archivedAt', 'archivedBy'],
    'vendors': ['id', 'name', 'categoryId', 'pic', 'description', 'chatContact', 'createdAt', 'createdBy'],
    'quotes': [
        'id', 'projectId', 'vendorId', 'categoryId', 'amount', 'status', 'notes', 'originalQuoteUrl',
        'approvedAt', 'approvedBy', 'archivedAt', 'archivedBy', 'createdAt', 'createdBy',
        'vendorArchivedAt', 'vendorArchivedBy',
    ],
}
NULLABLE = {'amount', 'approvedAt', 'approvedBy', 'archivedAt', 'archivedBy', 'vendorArchivedAt', 'vendorArchivedBy'}
TIMESTAMPS = {'createdAt', 'approvedAt', 'archivedAt', 'vendorArchivedAt'}
EMAILS = {'email', 'createdBy', 'approvedBy', 'archivedBy', 'vendorArchivedBy'}


def fail(message):
    sys.exit(f'ERROR: {message}')


def read(table):
    path = DATA_DIR / f'[PROD] Pantau Vendor - {table}.csv'
    if not path.exists():
        fail(f'missing file: {path}')
    with path.open(encoding='utf-8-sig', newline='') as handle:
        reader = csv.DictReader(handle)
        missing = [c for c in COLUMNS[table] if c not in (reader.fieldnames or [])]
        if missing:
            fail(f'{table}: missing columns {missing}')
        rows = [{c: (row[c] or '').strip() for c in COLUMNS[table]} for row in reader]
    rows = [row for row in rows if any(row.values())]
    for row in rows:
        for column in EMAILS & row.keys():
            row[column] = row[column].lower()
        key = 'email' if table == 'users' else 'id'
        if not row[key]:
            fail(f'{table}: row without {key}: {row}')
        for column in TIMESTAMPS & row.keys():
            if row[column]:
                try:
                    datetime.fromisoformat(row[column].replace('Z', '+00:00'))
                except ValueError:
                    fail(f'{table} {row[key]}: {column} is not ISO-8601: {row[column]!r}')
            elif column == 'createdAt':
                fail(f'{table} {row[key]}: createdAt is empty')
    keys = [row['email' if table == 'users' else 'id'] for row in rows]
    duplicates = sorted({k for k in keys if keys.count(k) > 1})
    if duplicates:
        fail(f'{table}: duplicate keys {duplicates}')
    return rows


def literal(column, value):
    if value == '' and column in NULLABLE:
        return 'null'
    if column == 'amount':
        return value
    if column == 'active':
        return value
    return "'" + value.replace("'", "''") + "'"


def insert(table, rows):
    if not rows:
        return f'-- no rows for {table}\n'
    columns = ', '.join(f'"{c}"' for c in COLUMNS[table])
    values = ',\n'.join(
        '  (' + ', '.join(literal(c, row[c]) for c in COLUMNS[table]) + ')' for row in rows
    )
    return f'insert into public.{table} ({columns}) values\n{values};\n'


def main():
    data = {table: read(table) for table in COLUMNS}

    for user in data['users']:
        user['active'] = user['active'].lower()
        if user['active'] not in ('true', 'false'):
            fail(f"users {user['email']}: active must be TRUE or FALSE")
        if user['role'] not in ('requester', 'approver'):
            fail(f"users {user['email']}: invalid role {user['role']!r}")
    if not any(u['role'] == 'approver' and u['active'] == 'true' for u in data['users']):
        fail('users: no active approver')

    test_ids = {p['id'] for p in data['projects'] if '[TEST]' in p['name'].upper()}
    all_project_ids = {p['id'] for p in data['projects']}
    data['projects'] = [p for p in data['projects'] if p['id'] not in test_ids]

    excluded = []
    kept = []
    for quote in data['quotes']:
        if quote['projectId'] not in all_project_ids:
            excluded.append((quote['id'], f"project {quote['projectId']} does not exist"))
        elif quote['projectId'] in test_ids:
            excluded.append((quote['id'], f"test project {quote['projectId']}"))
        else:
            kept.append(quote)
    data['quotes'] = kept

    category_ids = {c['id'] for c in data['categories']}
    vendor_ids = {v['id'] for v in data['vendors']}
    for vendor in data['vendors']:
        if vendor['categoryId'] not in category_ids:
            fail(f"vendors {vendor['id']}: unknown category {vendor['categoryId']}")
    for quote in data['quotes']:
        if quote['vendorId'] not in vendor_ids:
            fail(f"quotes {quote['id']}: unknown vendor {quote['vendorId']}")
        if quote['categoryId'] not in category_ids:
            fail(f"quotes {quote['id']}: unknown category {quote['categoryId']}")
        if quote['status'] not in ('waiting', 'submitted', 'negotiating', 'approved', 'rejected'):
            fail(f"quotes {quote['id']}: invalid status {quote['status']!r}")
        if quote['amount']:
            try:
                valid = Decimal(quote['amount']).is_finite()
            except InvalidOperation:
                valid = False
            if not valid:
                fail(f"quotes {quote['id']}: amount is not a number: {quote['amount']!r}")

    sql = 'begin;\n\n' + '\n'.join(insert(table, data[table]) for table in COLUMNS) + '\ncommit;\n'
    OUTPUT.write_text(sql, encoding='utf-8')

    print(f'Excluded test projects: {sorted(test_ids) or "none"}')
    print(f'Excluded quotes: {len(excluded)}')
    for quote_id, reason in excluded:
        print(f'  {quote_id}: {reason}')
    print('Rows to import:')
    for table in COLUMNS:
        print(f'  {table}: {len(data[table])}')
    print(f'Wrote {OUTPUT}')


if __name__ == '__main__':
    main()
