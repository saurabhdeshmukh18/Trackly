// A minimal Supabase-shaped client that runs against the in-memory demo store.
// Implements only the surface used by this app:
//   .auth.{getUser,signInWithPassword,signUp,signOut}
//   .from(table).{select,insert,update,delete,eq,in,order,limit,single,maybeSingle}
//   plus simple FK-join syntax in select strings:
//     "alias:profiles!project_members_user_id_fkey(id, full_name, ...)"

import { cookies } from "next/headers";
import { DEMO_USER, getStore, newId } from "./store";

export const DEMO_SESSION_COOKIE = "demo_session";

type Row = Record<string, any>;

type Result<T = any> = { data: T; error: { message: string } | null; count?: number | null };

// ---------------------------------------------------------------------------
// Foreign-key map: { fkName: { table: 'targetTable', column: 'sourceCol' } }
// ---------------------------------------------------------------------------
const FK_MAP: Record<string, { table: string; column: string }> = {
  project_members_user_id_fkey: { table: "profiles", column: "user_id" },
  comments_author_id_fkey: { table: "profiles", column: "author_id" },
  tasks_assignee_id_fkey: { table: "profiles", column: "assignee_id" },
  tasks_created_by_fkey: { table: "profiles", column: "created_by" },
  projects_owner_id_fkey: { table: "profiles", column: "owner_id" },
};

// ---------------------------------------------------------------------------
// select-string parser
//   "id, name, profiles:profiles!fk_name(id, full_name)"
// ---------------------------------------------------------------------------
type Join = {
  alias: string;
  table: string;
  fkName: string;
  fields: string[];
};

type ParsedSelect = { fields: string[]; joins: Join[]; star: boolean };

function parseSelect(input: string): ParsedSelect {
  const fields: string[] = [];
  const joins: Join[] = [];
  let star = false;

  let i = 0;
  let buf = "";
  while (i < input.length) {
    const ch = input[i];
    if (ch === "(") {
      // Pull the alias / table / fk from `buf` ending in something like "alias:table!fk"
      const headerEnd = buf.lastIndexOf(",");
      const header = buf.slice(headerEnd + 1).trim();
      buf = buf.slice(0, headerEnd + 1);
      // header forms: "alias:table!fk" | "table!fk" | "table"
      let alias: string;
      let table: string;
      let fkName = "";
      const aliasSplit = header.split(":");
      if (aliasSplit.length === 2) {
        alias = aliasSplit[0].trim();
        const rest = aliasSplit[1].trim();
        const bangSplit = rest.split("!");
        table = bangSplit[0].trim();
        fkName = (bangSplit[1] || "").trim();
      } else {
        const bangSplit = header.split("!");
        table = bangSplit[0].trim();
        alias = table;
        fkName = (bangSplit[1] || "").trim();
      }
      // Read until matching close paren
      let depth = 1;
      let inner = "";
      i++;
      while (i < input.length && depth > 0) {
        const c = input[i];
        if (c === "(") depth++;
        else if (c === ")") {
          depth--;
          if (depth === 0) break;
        }
        inner += c;
        i++;
      }
      const innerFields = inner
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      joins.push({ alias, table, fkName, fields: innerFields });
      i++; // consume ')'
      continue;
    }
    if (ch === ",") {
      const tok = buf.trim();
      if (tok) {
        if (tok === "*") star = true;
        else fields.push(tok);
      }
      buf = "";
      i++;
      continue;
    }
    buf += ch;
    i++;
  }
  const tail = buf.trim();
  if (tail) {
    if (tail === "*") star = true;
    else fields.push(tail);
  }
  return { fields, joins, star };
}

function projectRow(row: Row, parsed: ParsedSelect): Row {
  if (parsed.star && parsed.joins.length === 0) return { ...row };
  const out: Row = {};
  if (parsed.star) Object.assign(out, row);
  for (const f of parsed.fields) out[f] = row[f];
  // Always preserve joined relation keys so callers can read them.
  for (const join of parsed.joins) out[join.alias] = row[join.alias];
  return out;
}

function applyJoins(rows: Row[], parsed: ParsedSelect, store: ReturnType<typeof getStore>): Row[] {
  if (parsed.joins.length === 0) return rows;
  return rows.map((row) => {
    const out = { ...row };
    for (const join of parsed.joins) {
      const fk = FK_MAP[join.fkName];
      if (!fk) {
        out[join.alias] = null;
        continue;
      }
      const sourceVal = row[fk.column];
      if (sourceVal == null) {
        out[join.alias] = null;
        continue;
      }
      const tableRows = (store as any)[fk.table] as Row[];
      const target = tableRows.find((r) => r.id === sourceVal);
      if (!target) {
        out[join.alias] = null;
        continue;
      }
      const sub: Row = {};
      for (const f of join.fields) sub[f] = (target as Row)[f];
      out[join.alias] = sub;
    }
    return out;
  });
}

// ---------------------------------------------------------------------------
// Query builder. Wraps a single in-memory table; accumulates filters/sorts.
// ---------------------------------------------------------------------------
type Op = "select" | "insert" | "update" | "delete";
type Filter = { kind: "eq" | "in"; column: string; value: any };

class QueryBuilder<T = any> implements PromiseLike<Result<T>> {
  private op: Op = "select";
  private filters: Filter[] = [];
  private sorts: { column: string; ascending: boolean }[] = [];
  private parsed: ParsedSelect = { fields: [], joins: [], star: true };
  private hasSelect = false;
  private values: Row | Row[] | null = null;
  private singleMode: "single" | "maybe" | null = null;
  private limitVal: number | null = null;

  constructor(private table: string) {}

  private get rows(): Row[] {
    return (getStore() as any)[this.table] as Row[];
  }

  private set rows(v: Row[]) {
    (getStore() as any)[this.table] = v;
  }

  // ---- entry-point methods ----
  select(columns?: string): this {
    this.op = this.op === "select" ? "select" : this.op;
    this.parsed = parseSelect(columns ?? "*");
    this.hasSelect = true;
    return this;
  }

  insert(values: Row | Row[]): this {
    this.op = "insert";
    this.values = values;
    return this;
  }

  update(values: Row): this {
    this.op = "update";
    this.values = values;
    return this;
  }

  delete(): this {
    this.op = "delete";
    return this;
  }

  // ---- filter methods ----
  eq(column: string, value: any): this {
    this.filters.push({ kind: "eq", column, value });
    return this;
  }

  in(column: string, values: any[]): this {
    this.filters.push({ kind: "in", column, value: values });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    this.sorts.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  limit(n: number): this {
    this.limitVal = n;
    return this;
  }

  single(): this {
    this.singleMode = "single";
    return this;
  }

  maybeSingle(): this {
    this.singleMode = "maybe";
    return this;
  }

  // ---- execution ----
  private match(row: Row): boolean {
    for (const f of this.filters) {
      if (f.kind === "eq") {
        if (row[f.column] !== f.value) return false;
      } else if (f.kind === "in") {
        if (!(f.value as any[]).includes(row[f.column])) return false;
      }
    }
    return true;
  }

  private compareSort(a: Row, b: Row): number {
    for (const s of this.sorts) {
      const av = a[s.column];
      const bv = b[s.column];
      if (av === bv) continue;
      if (av == null) return s.ascending ? -1 : 1;
      if (bv == null) return s.ascending ? 1 : -1;
      if (av < bv) return s.ascending ? -1 : 1;
      if (av > bv) return s.ascending ? 1 : -1;
    }
    return 0;
  }

  private execute(): Result<any> {
    try {
      if (this.op === "select") {
        let out = this.rows.filter((r) => this.match(r));
        if (this.sorts.length > 0) out = [...out].sort((a, b) => this.compareSort(a, b));
        if (this.limitVal != null) out = out.slice(0, this.limitVal);
        out = applyJoins(out, this.parsed, getStore());
        out = out.map((r) => projectRow(r, this.parsed));
        return this.finalize(out);
      }

      if (this.op === "insert") {
        const vals = Array.isArray(this.values) ? this.values : [this.values];
        const inserted: Row[] = [];
        for (const v of vals) {
          const row = { ...(v as Row) };
          if (!row.id && this.tableHasId()) row.id = newId();
          if ("created_at" in row && !row.created_at) row.created_at = new Date().toISOString();
          if ("updated_at" in row && !row.updated_at) row.updated_at = new Date().toISOString();
          this.rows.push(row);
          inserted.push(row);

          // Mirror schema triggers: when a project is inserted, auto-add owner as member.
          if (this.table === "projects" && row.owner_id) {
            const store = getStore();
            store.project_members.push({
              project_id: row.id,
              user_id: row.owner_id,
              role: "owner",
              created_at: new Date().toISOString(),
            } as any);
          }
        }
        // After insert, if the user chains .select(...).single(), apply it.
        if (this.hasSelect) {
          let out = applyJoins(inserted, this.parsed, getStore());
          out = out.map((r) => projectRow(r, this.parsed));
          return this.finalize(out);
        }
        return { data: null, error: null };
      }

      if (this.op === "update") {
        const patch = this.values as Row;
        const matchedIds: any[] = [];
        for (const r of this.rows) {
          if (this.match(r)) {
            Object.assign(r, patch);
            if ("updated_at" in r) r.updated_at = new Date().toISOString();
            matchedIds.push(r.id);
          }
        }
        return { data: null, error: null, count: matchedIds.length };
      }

      if (this.op === "delete") {
        const before = this.rows.length;
        this.rows = this.rows.filter((r) => !this.match(r));
        // Cascade some FKs that the schema has ON DELETE CASCADE.
        if (this.table === "projects") {
          const store = getStore();
          const liveProjectIds = new Set(store.projects.map((p) => p.id));
          store.project_members = store.project_members.filter((m) => liveProjectIds.has(m.project_id));
          const removedTaskIds: any[] = [];
          store.tasks = store.tasks.filter((t) => {
            if (!liveProjectIds.has(t.project_id)) {
              removedTaskIds.push(t.id);
              return false;
            }
            return true;
          });
          store.labels = store.labels.filter((l) => liveProjectIds.has(l.project_id));
          store.task_labels = store.task_labels.filter(
            (tl) => !removedTaskIds.includes(tl.task_id)
          );
          store.comments = store.comments.filter((c) => !removedTaskIds.includes(c.task_id));
        }
        if (this.table === "tasks") {
          const store = getStore();
          const liveTaskIds = new Set(store.tasks.map((t) => t.id));
          store.task_labels = store.task_labels.filter((tl) => liveTaskIds.has(tl.task_id));
          store.comments = store.comments.filter((c) => liveTaskIds.has(c.task_id));
        }
        if (this.table === "labels") {
          const store = getStore();
          const liveLabelIds = new Set(store.labels.map((l) => l.id));
          store.task_labels = store.task_labels.filter((tl) => liveLabelIds.has(tl.label_id));
        }
        return { data: null, error: null, count: before - this.rows.length };
      }

      return { data: null, error: { message: "Unsupported operation" } };
    } catch (e) {
      return { data: null, error: { message: (e as Error).message } };
    }
  }

  private tableHasId() {
    return !["project_members", "task_labels"].includes(this.table);
  }

  private finalize(rows: Row[]): Result<any> {
    if (this.singleMode === "single") {
      if (rows.length === 0) return { data: null, error: { message: "Row not found" } };
      return { data: rows[0], error: null };
    }
    if (this.singleMode === "maybe") {
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null };
  }

  then<TResult1 = Result<T>, TResult2 = never>(
    onfulfilled?: ((value: Result<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute() as Result<T>).then(onfulfilled, onrejected);
  }
}

// ---------------------------------------------------------------------------
// Auth (cookie-based session)
// ---------------------------------------------------------------------------
type AuthUser = { id: string; email: string };

class DemoAuth {
  async getUser(): Promise<{ data: { user: AuthUser | null }; error: null }> {
    const c = await cookies();
    const session = c.get(DEMO_SESSION_COOKIE)?.value;
    if (!session) return { data: { user: null }, error: null };
    return {
      data: {
        user: { id: DEMO_USER.id, email: DEMO_USER.email },
      },
      error: null,
    };
  }

  async signInWithPassword(creds: { email: string; password: string }) {
    const emailOk = creds.email.trim().toLowerCase() === DEMO_USER.email;
    const passOk = creds.password === DEMO_USER.password;
    if (!emailOk || !passOk) {
      return {
        data: { user: null, session: null },
        error: { message: "Invalid email or password" },
      };
    }
    const c = await cookies();
    c.set(DEMO_SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return {
      data: { user: { id: DEMO_USER.id, email: DEMO_USER.email }, session: { user: { id: DEMO_USER.id } } },
      error: null,
    };
  }

  async signUp(_args: any) {
    return {
      data: { user: null, session: null },
      error: {
        message:
          "Sign-up is disabled in demo mode. Use the seeded account: saurabh@project.com / 12345678.",
      },
    };
  }

  async signOut() {
    const c = await cookies();
    c.delete(DEMO_SESSION_COOKIE);
    return { error: null };
  }
}

export class DemoSupabaseClient {
  auth = new DemoAuth();
  from(table: string) {
    return new QueryBuilder(table);
  }
}

export function createDemoClient() {
  return new DemoSupabaseClient();
}
