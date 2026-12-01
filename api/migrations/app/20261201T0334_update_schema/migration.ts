#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/21a973c31f25511ae46baf7cb9ff240e5f5670b824be139e091e84ab3b30b712/contract';
import startContract from '../../snapshots/21a973c31f25511ae46baf7cb9ff240e5f5670b824be139e091e84ab3b30b712/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f9de0205327d908c884b0497365af322796590f254bfd7df9a225d51542bf1de/contract';
import endContract from '../../snapshots/f9de0205327d908c884b0497365af322796590f254bfd7df9a225d51542bf1de/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Location',
        column: col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Location',
        column: col('expiresAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Location',
        column: col('hours', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Location',
        column: col('startTime', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
