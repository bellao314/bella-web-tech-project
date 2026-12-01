#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/f081071b3a1d1a3edddddf24e9c250909c936bb8357b521af43300a85152f69e/contract';
import endContract from '../../snapshots/f081071b3a1d1a3edddddf24e9c250909c936bb8357b521af43300a85152f69e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f9de0205327d908c884b0497365af322796590f254bfd7df9a225d51542bf1de/contract';
import startContract from '../../snapshots/f9de0205327d908c884b0497365af322796590f254bfd7df9a225d51542bf1de/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('banner', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('logo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Vendor',
        column: col('banner', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Vendor',
        column: col('keywords', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Vendor',
        column: col('logo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Vendor',
        constraint: 'Vendor_keywords_elem_not_null_f10c6f3f',
        expression: 'array_position("keywords", NULL) IS NULL',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
