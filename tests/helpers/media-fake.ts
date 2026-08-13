import { randomBytes } from "node:crypto";

/**
 * In-memory fake for the Mongoose `Media` model, matching only the query
 * surface the API routes use (find/findOne/findOneAndUpdate/create/
 * updateMany/deleteMany/countDocuments + chainable sort/skip/limit/select/
 * lean/exec and aggregate). Docs are mutable plain objects with `save()`.
 *
 * Installed per test file via the vi.hoisted + vi.mock pattern:
 *
 *   const media = vi.hoisted(() => ({ store: null as FakeMediaStore | null }));
 *   vi.mock("@/models/Media", async () => {
 *     const { makeFakeMedia } = await import("../helpers/media-fake");
 *     media.store = makeFakeMedia();
 *     return { Media: media.store };
 *   });
 */

export interface FakeMediaDoc {
  _id: string;
  userId: string;
  type: "image" | "video";
  originalName: string;
  url: string;
  thumbnailUrl: string;
  publicId: string;
  resourceType: string;
  format: string;
  size: number;
  width: number;
  height: number;
  duration: number | null;
  isFavorite: boolean;
  isDeleted: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  save: () => Promise<FakeMediaDoc>;
}

type Filter = Record<string, unknown>;

export interface FakeMediaStore {
  docs: FakeMediaDoc[];
  reset: () => void;
  seed: (overrides?: Partial<FakeMediaDoc>) => FakeMediaDoc;
  findOne: (filter: Filter) => Promise<FakeMediaDoc | null>;
  findById: (id: string) => { select: (fields: string) => { lean: () => { exec: () => Promise<FakeMediaDoc | null> } } };
  findOneAndUpdate: (
    filter: Filter,
    update: { $set?: Record<string, unknown> },
  ) => Promise<FakeMediaDoc | null>;
  find: (filter: Filter) => FakeQuery;
  create: (data: Record<string, unknown>) => Promise<FakeMediaDoc>;
  updateMany: (
    filter: Filter,
    update: { $set?: Record<string, unknown> },
  ) => Promise<{ modifiedCount: number }>;
  deleteMany: (filter: Filter) => Promise<{ deletedCount: number }>;
  countDocuments: (filter: Filter) => Promise<number>;
  aggregate: (stages: unknown[]) => { exec: () => Promise<unknown[]> };
}

export interface FakeQuery {
  select: () => FakeQuery;
  sort: (spec: Record<string, 1 | -1>) => FakeQuery;
  skip: (n: number) => FakeQuery;
  limit: (n: number) => FakeQuery;
  lean: () => FakeQuery;
  exec: () => Promise<FakeMediaDoc[]>;
}

function value(doc: FakeMediaDoc, key: string): unknown {
  return (doc as unknown as Record<string, unknown>)[key];
}

function eq(a: unknown, b: unknown): boolean {
  return String(a) === String(b);
}

function matches(doc: FakeMediaDoc, filter: Filter): boolean {
  return Object.entries(filter).every(([key, cond]) => {
    const actual = value(doc, key);
    if (cond !== null && typeof cond === "object") {
      const c = cond as Record<string, unknown>;
      if ("$in" in c) return (c.$in as unknown[]).some((v) => eq(actual, v));
      if ("$lt" in c) return new Date(actual as string | Date) < new Date(c.$lt as string | Date);
      if ("$lte" in c) return new Date(actual as string | Date) <= new Date(c.$lte as string | Date);
      if ("$gt" in c) return new Date(actual as string | Date) > new Date(c.$gt as string | Date);
      if ("$gte" in c) return new Date(actual as string | Date) >= new Date(c.$gte as string | Date);
      if ("$ne" in c) return !eq(actual, c.$ne);
      if ("$regex" in c) {
        const re = new RegExp(c.$regex as RegExp | string, (c.$options as string) ?? "");
        return re.test(String(actual));
      }
    }
    return eq(actual, cond);
  });
}

function cmpVal(v: unknown): string | number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  return String(v);
}

function queryFactory(run: () => FakeMediaDoc[]): FakeQuery {
  let sortSpec: Record<string, 1 | -1> | undefined;
  let skipN = 0;
  let limitN: number | undefined;
  const q: FakeQuery = {
    select: () => q,
    sort: (spec: Record<string, 1 | -1>) => {
      sortSpec = spec;
      return q;
    },
    skip: (n: number) => {
      skipN = n;
      return q;
    },
    limit: (n: number) => {
      limitN = n;
      return q;
    },
    lean: () => q,
    exec: () => {
      let out = run();
      if (sortSpec) {
        // MongoDB semantics: compare every key of the spec in order, so a
        // `_id` tie-breaker (deterministic pagination) is honored too.
        const keys = Object.entries(sortSpec);
        out = [...out].sort((a, b) => {
          for (const [key, dir] of keys) {
            const av = cmpVal((a as unknown as Record<string, unknown>)[key]);
            const bv = cmpVal((b as unknown as Record<string, unknown>)[key]);
            const cmp = av < bv ? -1 : av > bv ? 1 : 0;
            if (cmp !== 0) return cmp * (dir as number);
          }
          return 0;
        });
      }
      if (skipN > 0) out = out.slice(skipN);
      if (limitN !== undefined) out = out.slice(0, limitN);
      return Promise.resolve(out);
    },
  };
  return q;
}

function newId(): string {
  return randomBytes(12).toString("hex");
}

export function makeFakeMedia(): FakeMediaStore {
  const docs: FakeMediaDoc[] = [];

  const store: FakeMediaStore = {
    docs,
    reset: () => {
      docs.length = 0;
    },
    seed: (overrides = {}) => {
      const now = new Date();
      const doc: FakeMediaDoc = {
        _id: newId(),
        userId: "64b000000000000000000000",
        type: "image",
        originalName: "photo.jpg",
        url: "https://res.cloudinary.com/test/seed",
        thumbnailUrl: "",
        publicId: "",
        resourceType: "image",
        format: "jpg",
        size: 1024,
        width: 100,
        height: 100,
        duration: null,
        isFavorite: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        ...overrides,
        save: async () => doc,
      };
      docs.push(doc);
      return doc;
    },
    findOne: async (filter) => docs.find((d) => matches(d, filter)) ?? null,
    findById: (id: string) => ({
      select: () => ({
        lean: () => ({
          exec: async () => docs.find((d) => d._id === id) ?? null,
        }),
      }),
    }),
    findOneAndUpdate: async (filter, update) => {
      const doc = docs.find((d) => matches(d, filter)) ?? null;
      if (!doc) return null;
      if (update.$set) Object.assign(doc, update.$set);
      doc.updatedAt = new Date();
      return doc;
    },
    find: (filter) => queryFactory(() => docs.filter((d) => matches(d, filter))),
    create: async (data) => {
      const now = new Date();
      const doc: FakeMediaDoc = {
        _id: newId(),
        userId: "64b000000000000000000000",
        type: "image",
        originalName: "",
        url: "",
        thumbnailUrl: "",
        publicId: "",
        resourceType: "image",
        format: "",
        size: 0,
        width: 0,
        height: 0,
        duration: null,
        isFavorite: false,
        isDeleted: false,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        save: async () => doc,
        ...data,
      };
      docs.push(doc);
      return doc;
    },
    updateMany: async (filter, update) => {
      const matched = docs.filter((d) => matches(d, filter));
      for (const d of matched) {
        if (update.$set) Object.assign(d, update.$set);
        d.updatedAt = new Date();
      }
      return { modifiedCount: matched.length };
    },
    deleteMany: async (filter) => {
      const before = docs.length;
      for (let i = docs.length - 1; i >= 0; i -= 1) {
        if (matches(docs[i], filter)) docs.splice(i, 1);
      }
      return { deletedCount: before - docs.length };
    },
    countDocuments: async (filter) => docs.filter((d) => matches(d, filter)).length,
    aggregate: () => ({ exec: async () => [] }),
  };

  return store;
}