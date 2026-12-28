import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const BACKEND_DIR = resolve(__dirname, '../..');
const ROOT_DIR = resolve(BACKEND_DIR, '..');
const OUT_DIR = join(BACKEND_DIR, 'drizzle-d1');
const DATA_DIR = join(OUT_DIR, 'data');

const DEFAULT_D1_DATABASE_ID = '9c917044-f391-4a44-8f7f-1351a6cb5b32';
const MAX_STMT_BYTES = 32_000;
const MAX_FILE_BYTES = 450_000;

try {
  process.loadEnvFile(join(ROOT_DIR, '.env'));
} catch {
  // Ignore if .env is not present and env vars are already exported
}
try {
  process.loadEnvFile(join(ROOT_DIR, '.env.local'));
} catch {
  // Ignore if .env.local is not present
}

interface PgColumnRow {
  table_name: string;
  column_name: string;
  data_type: string;
  udt_name: string;
  is_nullable: 'YES' | 'NO';
  column_default: string | null;
}

interface PgPkRow {
  table_name: string;
  column_name: string;
}

interface PgFkRow {
  table_name: string;
  column_name: string;
  ref_table: string;
  ref_col: string;
  delete_rule: string;
}

interface PgIndexRow {
  tablename: string;
  indexname: string;
  indexdef: string;
}

function createPgPool(): Pool {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL is not set in environment or .env');
  }
  const parsed = new URL(rawUrl);
  const isSupabase =
    parsed.hostname.includes('supabase.co') ||
    parsed.hostname.includes('pooler.supabase.com');
  parsed.searchParams.delete('sslmode');
  return new Pool({
    connectionString: parsed.toString(),
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    max: 4,
  });
}

function mapPgTypeToSqlite(dataType: string): 'TEXT' | 'INTEGER' | 'REAL' {
  switch (dataType) {
    case 'boolean':
    case 'integer':
    case 'bigint':
    case 'smallint':
      return 'INTEGER';
    case 'real':
    case 'double precision':
    case 'numeric':
    case 'decimal':
      return 'REAL';
    default:
      return 'TEXT';
  }
}

function mapPgDefaultToSqlite(pgDefault: string | null, dataType: string): string | null {
  if (!pgDefault) return null;
  const trimmed = pgDefault.trim();
  if (trimmed === 'gen_random_uuid()') {
    return "(lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))))";
  }
  if (trimmed === 'now()' || trimmed === 'CURRENT_TIMESTAMP') {
    return "(strftime('%Y-%m-%dT%H:%M:%fZ','now'))";
  }
  if (dataType === 'boolean') {
    if (trimmed === 'true') return '1';
    if (trimmed === 'false') return '0';
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return trimmed;
  }
  // Strip Postgres type casts like 'foo'::text or '[]'::jsonb
  const castMatch = trimmed.match(/^('(?:[^']|'')*')::[a-zA-Z0-9_ ]+$/);
  if (castMatch) {
    return castMatch[1];
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed;
  }
  return null;
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function toSqliteLiteral(value: unknown, dataType: string): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (dataType === 'boolean') {
    return value ? '1' : '0';
  }
  if (dataType === 'integer' || dataType === 'bigint' || dataType === 'smallint') {
    const n = Number(value);
    return Number.isFinite(n) ? String(Math.trunc(n)) : 'NULL';
  }
  if (dataType === 'real' || dataType === 'double precision' || dataType === 'numeric' || dataType === 'decimal') {
    const n = Number(value);
    return Number.isFinite(n) ? String(n) : 'NULL';
  }
  if (dataType === 'jsonb' || dataType === 'json') {
    const jsonStr = typeof value === 'string' ? value : JSON.stringify(value);
    return escapeSqliteString(jsonStr);
  }
  if (value instanceof Date) {
    return escapeSqliteString(value.toISOString());
  }
  if (Buffer.isBuffer(value)) {
    return `X'${value.toString('hex')}'`;
  }
  return escapeSqliteString(String(value));
}

function escapeSqliteString(raw: string): string {
  // Remove NUL bytes if any exist in text, as SQLite strings terminate at \0 if not stripped.
  const cleaned = raw.replace(/\0/g, '');
  // If string contains CR or LF, preserve exact characters cleanly without raw breaking if needed,
  // or keep inside SQLite single-quoted string with char(10)/char(13) concatenation when newlines exist
  // so CLI/HTTP parsers that split lines never corrupt multi-line SQL literals.
  if (cleaned.includes('\n') || cleaned.includes('\r')) {
    const parts: string[] = [];
    let current = '';
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (ch === '\n') {
        if (current.length > 0) {
          parts.push(`'${current.replace(/'/g, "''")}'`);
          current = '';
        }
        parts.push('char(10)');
      } else if (ch === '\r') {
        if (current.length > 0) {
          parts.push(`'${current.replace(/'/g, "''")}'`);
          current = '';
        }
        parts.push('char(13)');
      } else {
        current += ch;
      }
    }
    if (current.length > 0) {
      parts.push(`'${current.replace(/'/g, "''")}'`);
    }
    return parts.length > 0 ? parts.join(' || ') : "''";
  }
  return `'${cleaned.replace(/'/g, "''")}'`;
}

function topoSortTables(tables: string[], fks: PgFkRow[]): string[] {
  const inDegree = new Map<string, number>();
  const children = new Map<string, Set<string>>();
  for (const t of tables) {
    inDegree.set(t, 0);
    children.set(t, new Set());
  }

  for (const fk of fks) {
    if (fk.table_name === fk.ref_table) continue;
    if (!inDegree.has(fk.table_name) || !inDegree.has(fk.ref_table)) continue;
    const set = children.get(fk.ref_table)!;
    if (!set.has(fk.table_name)) {
      set.add(fk.table_name);
      inDegree.set(fk.table_name, (inDegree.get(fk.table_name) ?? 0) + 1);
    }
  }

  const queue = tables.filter((t) => (inDegree.get(t) ?? 0) === 0).sort();
  const ordered: string[] = [];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    ordered.push(curr);
    for (const child of Array.from(children.get(curr) ?? []).sort()) {
      const nextDeg = (inDegree.get(child) ?? 0) - 1;
      inDegree.set(child, nextDeg);
      if (nextDeg === 0) {
        queue.push(child);
        queue.sort();
      }
    }
  }

  for (const t of tables) {
    if (!ordered.includes(t)) ordered.push(t);
  }
  return ordered;
}

function convertPgIndexToSqlite(idx: PgIndexRow, pkIndexNames: Set<string>): string | null {
  if (pkIndexNames.has(idx.indexname)) return null;
  const match = idx.indexdef.match(
    /^CREATE\s+(UNIQUE\s+)?INDEX\s+([^\s]+)\s+ON\s+(?:public\.)?([^\s]+)\s+USING\s+btree\s*\((.+)\)$/i,
  );
  if (!match) {
    return `-- Skipped unsupported index ${idx.indexname}: ${idx.indexdef}`;
  }
  const isUnique = Boolean(match[1]);
  const indexName = match[2].replace(/^"|"$/g, '');
  const tableName = match[3].replace(/^"|"$/g, '');
  const cols = match[4];
  return `CREATE ${isUnique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS ${quoteIdent(indexName)} ON ${quoteIdent(tableName)} (${cols});`;
}

async function generateD1Migration() {
  const pool = createPgPool();
  try {
    const tableRes = await pool.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`,
    );
    const allTables = tableRes.rows.map((r) => r.table_name);

    const colRes = await pool.query<PgColumnRow>(
      `SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_schema = 'public'
       ORDER BY table_name, ordinal_position`,
    );

    const pkRes = await pool.query<PgPkRow>(
      `SELECT tc.table_name, kcu.column_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
       WHERE tc.table_schema = 'public'
         AND tc.constraint_type = 'PRIMARY KEY'
       ORDER BY tc.table_name, kcu.ordinal_position`,
    );

    const pkIndexNameRes = await pool.query<{ indexname: string }>(
      `SELECT constraint_name AS indexname
       FROM information_schema.table_constraints
       WHERE table_schema = 'public' AND constraint_type = 'PRIMARY KEY'`,
    );
    const pkIndexNames = new Set(pkIndexNameRes.rows.map((r) => r.indexname));

    const fkRes = await pool.query<PgFkRow>(
      `SELECT tc.table_name,
              kcu.column_name,
              ccu.table_name AS ref_table,
              ccu.column_name AS ref_col,
              rc.delete_rule
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
       JOIN information_schema.constraint_column_usage ccu
         ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
       JOIN information_schema.referential_constraints rc
         ON rc.constraint_name = tc.constraint_name
        AND rc.constraint_schema = tc.table_schema
       WHERE tc.table_schema = 'public'
         AND tc.constraint_type = 'FOREIGN KEY'
       ORDER BY tc.table_name, kcu.column_name`,
    );

    const idxRes = await pool.query<PgIndexRow>(
      `SELECT tablename, indexname, indexdef
       FROM pg_indexes
       WHERE schemaname = 'public'
       ORDER BY tablename, indexname`,
    );

    const orderedTables = topoSortTables(allTables, fkRes.rows);

    const colsByTable = new Map<string, PgColumnRow[]>();
    for (const col of colRes.rows) {
      const list = colsByTable.get(col.table_name) ?? [];
      list.push(col);
      colsByTable.set(col.table_name, list);
    }

    const pksByTable = new Map<string, string[]>();
    for (const pk of pkRes.rows) {
      const list = pksByTable.get(pk.table_name) ?? [];
      list.push(pk.column_name);
      pksByTable.set(pk.table_name, list);
    }

    const fksByTable = new Map<string, PgFkRow[]>();
    for (const fk of fkRes.rows) {
      const list = fksByTable.get(fk.table_name) ?? [];
      list.push(fk);
      fksByTable.set(fk.table_name, list);
    }

    // 1. Build 0000_schema.sql
    const schemaLines: string[] = [
      '-- Auto-generated Cloudflare D1 (SQLite) schema from Supabase Postgres public schema',
      `-- Generated at ${new Date().toISOString()}`,
      `-- Tables: ${orderedTables.length}`,
      '',
    ];

    for (const table of orderedTables) {
      const cols = colsByTable.get(table) ?? [];
      const pks = pksByTable.get(table) ?? [];
      const fks = fksByTable.get(table) ?? [];

      const colDefs: string[] = cols.map((col) => {
        const sqliteType = mapPgTypeToSqlite(col.data_type);
        const parts: string[] = [`  ${quoteIdent(col.column_name)} ${sqliteType}`];
        if (pks.length === 1 && pks[0] === col.column_name) {
          parts.push('PRIMARY KEY');
        }
        if (col.is_nullable === 'NO' && !(pks.length === 1 && pks[0] === col.column_name)) {
          parts.push('NOT NULL');
        }
        const sqliteDef = mapPgDefaultToSqlite(col.column_default, col.data_type);
        if (sqliteDef !== null) {
          parts.push(`DEFAULT ${sqliteDef}`);
        }
        return parts.join(' ');
      });

      if (pks.length > 1) {
        colDefs.push(`  PRIMARY KEY (${pks.map(quoteIdent).join(', ')})`);
      }

      for (const fk of fks) {
        const onDelete =
          fk.delete_rule === 'CASCADE' || fk.delete_rule === 'SET NULL' || fk.delete_rule === 'RESTRICT'
            ? ` ON DELETE ${fk.delete_rule}`
            : '';
        colDefs.push(
          `  FOREIGN KEY (${quoteIdent(fk.column_name)}) REFERENCES ${quoteIdent(fk.ref_table)}(${quoteIdent(fk.ref_col)})${onDelete}`,
        );
      }

      schemaLines.push(`CREATE TABLE IF NOT EXISTS ${quoteIdent(table)} (`);
      schemaLines.push(colDefs.join(',\n'));
      schemaLines.push(');');
      schemaLines.push('');
    }

    schemaLines.push('-- Indexes');
    for (const idx of idxRes.rows) {
      const sql = convertPgIndexToSqlite(idx, pkIndexNames);
      if (sql) schemaLines.push(sql);
    }
    schemaLines.push('');

    mkdirSync(OUT_DIR, { recursive: true });
    rmSync(DATA_DIR, { recursive: true, force: true });
    mkdirSync(DATA_DIR, { recursive: true });

    const schemaPath = join(OUT_DIR, '0000_schema.sql');
    writeFileSync(schemaPath, schemaLines.join('\n'), 'utf8');

    // 2. Export all table rows in topological order into size-bounded D1 SQL files
    let chunkIndex = 1;
    let currentChunkLines: string[] = [];
    let currentChunkBytes = 0;
    const chunkFiles: string[] = [];

    const flushChunk = () => {
      if (currentChunkLines.length === 0) return;
      const fileName = `data_${String(chunkIndex).padStart(4, '0')}.sql`;
      const filePath = join(DATA_DIR, fileName);
      writeFileSync(filePath, currentChunkLines.join('\n') + '\n', 'utf8');
      chunkFiles.push(fileName);
      chunkIndex++;
      currentChunkLines = [];
      currentChunkBytes = 0;
    };

    const pushStatement = (stmt: string) => {
      const stmtBytes = Buffer.byteLength(stmt, 'utf8') + 1;
      if (currentChunkBytes > 0 && currentChunkBytes + stmtBytes > MAX_FILE_BYTES) {
        flushChunk();
      }
      currentChunkLines.push(stmt);
      currentChunkBytes += stmtBytes;
    };

    const tableCounts: Record<string, number> = {};
    let totalRows = 0;
    let oversizedWarnings = 0;

    for (const table of orderedTables) {
      const cols = colsByTable.get(table) ?? [];
      const colNames = cols.map((c) => c.column_name);
      const colListSql = colNames.map(quoteIdent).join(', ');
      const orderCol = cols[0]?.column_name;
      const selectSql = orderCol
        ? `SELECT ${colListSql} FROM ${quoteIdent(table)} ORDER BY ${quoteIdent(orderCol)}`
        : `SELECT ${colListSql} FROM ${quoteIdent(table)}`;

      const res = await pool.query<Record<string, unknown>>(selectSql);
      tableCounts[table] = res.rows.length;
      totalRows += res.rows.length;

      if (res.rows.length === 0) continue;

      const insertPrefix = `INSERT OR IGNORE INTO ${quoteIdent(table)} (${colListSql}) VALUES `;
      let pendingTuples: string[] = [];
      let pendingBytes = Buffer.byteLength(insertPrefix, 'utf8') + 2;

      const flushPendingInsert = () => {
        if (pendingTuples.length === 0) return;
        const stmt = `${insertPrefix}${pendingTuples.join(',')};`;
        pushStatement(stmt);
        pendingTuples = [];
        pendingBytes = Buffer.byteLength(insertPrefix, 'utf8') + 2;
      };

      for (const row of res.rows) {
        const valuesSql = cols.map((col) => toSqliteLiteral(row[col.column_name], col.data_type));
        const tupleSql = `(${valuesSql.join(',')})`;
        const tupleBytes = Buffer.byteLength(tupleSql, 'utf8') + 1;

        if (tupleBytes > 95_000) {
          oversizedWarnings++;
          console.warn(`[WARN] Large row in ${table}: ${tupleBytes} bytes`);
        }

        if (
          pendingTuples.length > 0 &&
          (pendingBytes + tupleBytes > MAX_STMT_BYTES || pendingTuples.length >= 25)
        ) {
          flushPendingInsert();
        }

        pendingTuples.push(tupleSql);
        pendingBytes += tupleBytes;
      }

      flushPendingInsert();
    }

    flushChunk();

    const manifest = {
      generatedAt: new Date().toISOString(),
      targetD1DatabaseId: process.env.D1_DATABASE_ID || DEFAULT_D1_DATABASE_ID,
      tableCount: orderedTables.length,
      totalRows,
      chunkFiles,
      oversizedWarnings,
      tableOrder: orderedTables,
      tableCounts,
    };

    writeFileSync(join(DATA_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

    console.log(`Exported ${orderedTables.length} tables (${totalRows} rows) into ${chunkFiles.length} SQL chunk(s).`);
    console.log(`Schema: ${schemaPath}`);
    console.log(`Data:   ${DATA_DIR}`);
  } finally {
    await pool.end();
  }
}

async function d1Query(
  accountId: string,
  databaseId: string,
  apiToken: string,
  sql: string,
): Promise<unknown[]> {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql }),
    },
  );
  const json = (await res.json()) as {
    success: boolean;
    errors?: Array<{ code: number; message: string }>;
    result?: Array<{ results?: unknown[]; success?: boolean }>;
  };
  if (!res.ok || !json.success) {
    throw new Error(`D1 API error (${res.status}): ${JSON.stringify(json.errors ?? json)}`);
  }
  return json.result ?? [];
}

function splitTopLevelStatements(sqlContent: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingleQuote = false;

  const lines = sqlContent.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSingleQuote && (trimmed === '' || trimmed.startsWith('--'))) {
      continue;
    }
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      current += ch;
      if (ch === "'") {
        if (inSingleQuote && line[i + 1] === "'") {
          current += "'";
          i++;
        } else {
          inSingleQuote = !inSingleQuote;
        }
      } else if (ch === ';' && !inSingleQuote) {
        const stmt = current.trim();
        if (stmt.length > 1) statements.push(stmt);
        current = '';
      }
    }
    if (current.trim().length > 0) {
      current += '\n';
    }
  }
  if (current.trim().length > 0) {
    statements.push(current.trim());
  }
  return statements;
}

async function pushToCloudflareD1() {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || process.env.R2_ACCOUNT_ID;
  const databaseId = process.env.D1_DATABASE_ID || DEFAULT_D1_DATABASE_ID;

  if (!apiToken) {
    throw new Error(
      'CLOUDFLARE_API_TOKEN is required to push directly to Cloudflare D1 via API. Add CLOUDFLARE_API_TOKEN to .env or use wrangler d1 execute.',
    );
  }
  if (!accountId) {
    throw new Error('CLOUDFLARE_ACCOUNT_ID or R2_ACCOUNT_ID is required in .env');
  }

  const manifest = JSON.parse(readFileSync(join(DATA_DIR, 'manifest.json'), 'utf8')) as {
    tableOrder: string[];
    tableCounts: Record<string, number>;
    chunkFiles: string[];
  };

  console.log(`Uploading schema to Cloudflare D1 database ${databaseId}...`);
  const schemaSql = readFileSync(join(OUT_DIR, '0000_schema.sql'), 'utf8');
  const schemaStatements = splitTopLevelStatements(schemaSql);
  for (let i = 0; i < schemaStatements.length; i += 20) {
    const batch = schemaStatements.slice(i, i + 20).join('\n');
    await d1Query(accountId, databaseId, apiToken, batch);
  }
  console.log(`Schema applied (${schemaStatements.length} statements).`);

  const files = manifest.chunkFiles.length > 0
    ? manifest.chunkFiles
    : readdirSync(DATA_DIR).filter((f) => f.endsWith('.sql')).sort();

  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    const fileSql = readFileSync(join(DATA_DIR, file), 'utf8');
    const stmts = splitTopLevelStatements(fileSql);
    let batch = '';
    for (const stmt of stmts) {
      if (batch.length > 0 && batch.length + stmt.length > 90_000) {
        await d1Query(accountId, databaseId, apiToken, batch);
        batch = '';
      }
      batch += (batch ? '\n' : '') + stmt;
    }
    if (batch.length > 0) {
      await d1Query(accountId, databaseId, apiToken, batch);
    }
    console.log(`Uploaded [${idx + 1}/${files.length}] ${file} (${stmts.length} statements)`);
  }

  // Verify row counts on D1
  let mismatches = 0;
  for (const table of manifest.tableOrder) {
    const expected = manifest.tableCounts[table] ?? 0;
    const res = (await d1Query(
      accountId,
      databaseId,
      apiToken,
      `SELECT COUNT(*) AS n FROM ${quoteIdent(table)};`,
    )) as Array<{ results?: Array<{ n: number }> }>;
    const actual = Number(res[0]?.results?.[0]?.n ?? -1);
    if (actual !== expected) {
      mismatches++;
      console.error(`[MISMATCH] ${table}: expected ${expected}, D1 has ${actual}`);
    }
  }

  if (mismatches > 0) {
    throw new Error(`Verification failed with ${mismatches} table count mismatch(es).`);
  }
  console.log(`Verified all ${manifest.tableOrder.length} tables in Cloudflare D1 match Postgres row counts.`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const pushOnly = args.has('--push-only');
  const shouldPush = args.has('--push') || pushOnly;

  if (!pushOnly) {
    await generateD1Migration();
  }

  if (shouldPush) {
    await pushToCloudflareD1();
  } else if (process.env.CLOUDFLARE_API_TOKEN && args.has('--auto-push')) {
    await pushToCloudflareD1();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
