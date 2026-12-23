import { DataSource } from 'typeorm';
import { shouldUseDatabaseSsl } from '../database/database.module';
import { StorageService } from '../infrastructure/storage/storage.service';

const USAGE = 'Usage: node dist/scripts/copy-cloudinary-to-r2.js [--apply]';
// Broader than the URL pattern so links on other Cloudinary hosts are reported, not missed.
const MARKER = 'cloudinary.com';
// Written so JavaScript and PostgreSQL read it the same way: a URL is replaced exactly
// where it was found, never inside a longer URL that starts with it.
const URL_CHAR = `[^\\s"'<>()\\\\&]`;
const URL_PATTERN = new RegExp(
  `https?://res\\.cloudinary\\.com/${URL_CHAR}+`,
  'g',
);
const TEXT_TYPES = ['text', 'character varying', 'json', 'jsonb'];
const REQUEST_TIMEOUT_MS = 120_000;

export class CopyError extends Error {}

export interface Column {
  table: string;
  column: string;
  dataType: string;
}

export interface Target {
  url: string;
  key: string;
  cloudinaryPublicId: string;
  columns: Set<Column>;
}

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;
const label = (column: Column) => `${column.table}.${column.column}`;
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function findCloudinaryUrls(value: string): string[] {
  return value.match(URL_PATTERN) ?? [];
}

export function toR2Key(
  url: string,
  cloudName: string,
): { key: string; cloudinaryPublicId: string } | null {
  let segments: string[];
  try {
    segments = new URL(url).pathname.split('/').map(decodeURIComponent);
  } catch {
    throw new CopyError(`${url}: not a valid URL`);
  }
  const [, cloud, resourceType, delivery, ...path] = segments;
  if (cloud !== cloudName) return null;
  if (
    !['image', 'video', 'raw'].includes(resourceType) ||
    delivery !== 'upload'
  ) {
    throw new CopyError(`${url}: not a Cloudinary upload URL`);
  }
  const version = path.findIndex((segment) => /^v\d+$/.test(segment));
  if (version !== -1) path.splice(version, 1);
  if (path.length === 0 || path.some((segment) => segment === '')) {
    throw new CopyError(`${url}: no file path after /upload/`);
  }
  const key = path.join('/');
  // Cloudinary keeps the extension in the public id of raw files only.
  const cloudinaryPublicId =
    resourceType === 'raw' ? key : key.replace(/\.[^./]*$/, '');
  return { key, cloudinaryPublicId };
}

export function planTargets(
  urlColumns: Map<string, Set<Column>>,
  cloudName: string,
): { targets: Target[]; skipped: string[]; failures: string[] } {
  const targets: Target[] = [];
  const skipped: string[] = [];
  const failures: string[] = [];
  const urlByKey = new Map<string, string>();
  const withoutQuery = (url: string) => url.replace(/[?#].*$/, '');
  for (const [url, columns] of urlColumns) {
    try {
      const mapped = toR2Key(url, cloudName);
      if (!mapped) {
        skipped.push(url);
        continue;
      }
      const other = urlByKey.get(mapped.key);
      if (other === undefined) {
        urlByKey.set(mapped.key, url);
      } else if (withoutQuery(other) !== withoutQuery(url)) {
        throw new CopyError(
          `${url}: ${other} is already copied to ${mapped.key}`,
        );
      }
      targets.push({ url, ...mapped, columns });
    } catch (error) {
      if (!(error instanceof CopyError)) throw error;
      failures.push(error.message);
    }
  }
  return { targets, skipped, failures };
}

async function remote<T>(
  url: string,
  method: 'GET' | 'HEAD',
  read: (response: Response) => Promise<T>,
): Promise<T> {
  try {
    const response = await fetch(url.replace(/^http:/, 'https:'), {
      method,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new CopyError(`HTTP ${response.status}`);
    return await read(response);
  } catch (error) {
    const { message, cause } = error as Error & { cause?: unknown };
    const detail = cause instanceof Error ? ` (${cause.message})` : '';
    throw new CopyError(`${url}: ${message}${detail}`);
  }
}

const remoteSize = (url: string) =>
  remote(url, 'HEAD', async (response) => {
    const length = response.headers.get('content-length');
    if (length === null) throw new CopyError('no Content-Length');
    return Number(length);
  });

const download = (url: string) =>
  remote(url, 'GET', async (response) => {
    const contentType = response.headers.get('content-type');
    if (!contentType) throw new CopyError('no Content-Type');
    return { body: Buffer.from(await response.arrayBuffer()), contentType };
  });

async function rewrite(
  db: DataSource,
  target: Target,
  publicIdColumns: Column[],
  newUrl: string,
): Promise<void> {
  const pattern = `${escapeRegex(target.url)}(?!${URL_CHAR})`;
  const replacement = newUrl.replace(/\\/g, '\\\\');
  const tables = new Set([...target.columns].map((column) => column.table));
  await db.transaction(async (tx) => {
    for (const column of target.columns) {
      const name = ident(column.column);
      const cast = column.dataType.startsWith('json')
        ? `::${column.dataType}`
        : '';
      await tx.query(
        `UPDATE public.${ident(column.table)} SET ${name} = regexp_replace(${name}::text, $1, $2, 'g')${cast} WHERE ${name}::text ~ $1`,
        [pattern, replacement],
      );
    }
    for (const column of publicIdColumns.filter((c) => tables.has(c.table))) {
      await tx.query(
        `UPDATE public.${ident(column.table)} SET ${ident(column.column)} = $2 WHERE ${ident(column.column)} = $1`,
        [target.cloudinaryPublicId, target.key],
      );
    }
  });
}

function printCounts(title: string, counts: Map<Column, number>): void {
  if (counts.size === 0) return;
  console.log(title);
  for (const [column, rows] of counts) {
    console.log(`  ${label(column).padEnd(48)} ${rows} rows`);
  }
}

async function run(
  db: DataSource,
  storage: StorageService,
  cloudName: string,
  apply: boolean,
) {
  const columns: Column[] = await db.query(
    `SELECT c.table_name AS "table", c.column_name AS "column", c.data_type AS "dataType"
       FROM information_schema.columns c
       JOIN information_schema.tables t
         ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
        AND c.data_type::text = ANY($1::text[])
      ORDER BY 1, 2`,
    [TEXT_TYPES],
  );
  const publicIdColumns = columns.filter((c) => /publicid$/i.test(c.column));

  const rowCounts = new Map<Column, number>();
  const unparsed = new Map<Column, number>();
  const urlColumns = new Map<string, Set<Column>>();
  for (const column of columns) {
    const name = ident(column.column);
    const rows: { value: string }[] = await db.query(
      `SELECT ${name}::text AS value FROM public.${ident(column.table)} WHERE strpos(${name}::text, $1) > 0`,
      [MARKER],
    );
    if (rows.length === 0) continue;
    rowCounts.set(column, rows.length);
    for (const { value } of rows) {
      const urls = findCloudinaryUrls(value);
      if (value.split(MARKER).length - 1 > urls.length) {
        unparsed.set(column, (unparsed.get(column) ?? 0) + 1);
      }
      for (const url of urls) {
        if (!urlColumns.has(url)) urlColumns.set(url, new Set());
        urlColumns.get(url).add(column);
      }
    }
  }

  const { targets, skipped, failures } = planTargets(urlColumns, cloudName);

  console.log(
    apply
      ? 'Copying Cloudinary files to R2.'
      : 'Dry run: nothing is copied or changed. Pass --apply to copy.',
  );
  printCounts('Rows with Cloudinary links:', rowCounts);
  if (skipped.length > 0) {
    console.log(
      `Links to other Cloudinary accounts, left unchanged (${skipped.length}):`,
    );
    for (const url of skipped) console.log(`  ${url}`);
  }
  if (targets.length > 0) {
    console.log(`Example: ${targets[0].url}`);
    console.log(`     -> ${storage.urlFor(targets[0].key)}`);
  }
  if (!apply) {
    const publicIdCounts = new Map<Column, number>();
    for (const column of publicIdColumns) {
      const ids = targets
        .filter((t) => [...t.columns].some((c) => c.table === column.table))
        .map((t) => t.cloudinaryPublicId);
      if (ids.length === 0) continue;
      const [{ n }]: { n: number }[] = await db.query(
        `SELECT count(*)::int AS n FROM public.${ident(column.table)} WHERE ${ident(column.column)} = ANY($1::text[])`,
        [ids],
      );
      if (n > 0) publicIdCounts.set(column, n);
    }
    printCounts('publicId values to set to the R2 key:', publicIdCounts);
  }

  let present = 0;
  let copies = 0;
  let bytes = 0;
  for (const target of targets) {
    try {
      if (await storage.exists(target.key)) {
        present++;
        if (apply) {
          await rewrite(
            db,
            target,
            publicIdColumns,
            storage.urlFor(target.key),
          );
          console.log(`already in R2, links updated: ${target.key}`);
        }
        continue;
      }
      if (!apply) {
        bytes += await remoteSize(target.url);
        copies++;
        continue;
      }
      const file = await download(target.url);
      const newUrl = await storage.putObject(
        target.key,
        file.body,
        file.contentType,
      );
      await rewrite(db, target, publicIdColumns, newUrl);
      copies++;
      bytes += file.body.length;
      console.log(`copied ${target.key} (${file.body.length} bytes)`);
    } catch (error) {
      if (!(error instanceof CopyError)) throw error;
      failures.push(error.message);
    }
  }

  const size = `${bytes} bytes (${(bytes / 1024 / 1024).toFixed(1)} MB)`;
  console.log(
    `Files: ${urlColumns.size} found, ${present} already in R2, ${copies} ${apply ? 'copied' : 'to copy'}: ${size}.`,
  );
  printCounts(
    'Rows with Cloudinary text the script could not read as a URL (left unchanged):',
    unparsed,
  );
  if (failures.length > 0) {
    console.error(`Failed, links left unchanged (${failures.length}):`);
    for (const failure of failures) console.error(`  ${failure}`);
  }
  if (failures.length > 0 || unparsed.size > 0) process.exitCode = 1;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--apply')) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) {
    throw new Error(
      'CLOUDINARY_CLOUD_NAME is missing: set it to the Cloudinary account whose files are copied.',
    );
  }
  const storage = new StorageService();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing');
  const db = new DataSource({
    type: 'postgres',
    url,
    ssl: shouldUseDatabaseSsl(url) ? { rejectUnauthorized: false } : false,
  });
  await db.initialize();
  try {
    await run(db, storage, cloudName, args.includes('--apply'));
  } finally {
    await db.destroy();
  }
}

if (require.main === module) {
  main().catch((error: Error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
