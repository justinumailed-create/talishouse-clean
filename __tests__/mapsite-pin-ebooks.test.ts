import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { de } from "@/lib/i18n/dictionaries/de";
import {
  bookLinkedPinId,
  booksLinkedToPin,
  groupStorageObjectsByBucket,
  storageObjectFromUrl,
  storageObjectsToRemove,
  withBookPinLink,
} from "@/lib/talispros/mapsite-pin-ebooks";

const STORAGE = "https://x.supabase.co/storage/v1/object/public/talisbooks-assets";

type Row = Record<string, unknown>;

/** Tiny in-memory stand-in for the Supabase admin client used by the services. */
function fakeSupabase(tables: Record<string, Row[]>) {
  const log: string[] = [];
  const removed: Array<{ bucket: string; paths: string[] }> = [];
  function query(table: string) {
    const filters: Array<(row: Row) => boolean> = [];
    let op: "select" | "update" | "delete" = "select";
    let patch: Row = {};
    const rows = () => (tables[table] ?? []).filter((row) => filters.every((f) => f(row)));
    const builder = {
      select: () => builder,
      update: (next: Row) => {
        op = "update";
        patch = next;
        return builder;
      },
      delete: () => {
        op = "delete";
        return builder;
      },
      eq: (column: string, value: unknown) => {
        filters.push((row) => row[column] === value);
        return builder;
      },
      ilike: (column: string, value: string) => {
        filters.push((row) => String(row[column] ?? "").toLowerCase() === value.toLowerCase());
        return builder;
      },
      in: (column: string, values: unknown[]) => {
        filters.push((row) => values.includes(row[column]));
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      then: (resolveFn: (value: { data: Row[]; error: null }) => unknown) => {
        const hit = rows();
        if (op === "update") {
          for (const row of hit) Object.assign(row, patch);
          log.push(`update ${table} ${hit.length}`);
        } else if (op === "delete") {
          tables[table] = (tables[table] ?? []).filter((row) => !hit.includes(row));
          log.push(`delete ${table} ${hit.length}`);
        }
        return Promise.resolve({ data: hit, error: null }).then(resolveFn);
      },
    };
    return builder;
  }
  return {
    client: {
      from: query,
      storage: {
        from: (bucket: string) => ({
          remove: async (paths: string[]) => {
            removed.push({ bucket, paths });
            return { data: paths.map((name) => ({ name })), error: null };
          },
        }),
      },
    },
    tables,
    log,
    removed,
  };
}

describe("PIN eBook link helpers", () => {
  it("reads and writes the pinId link without touching other metadata", () => {
    expect(bookLinkedPinId({ pinId: " p1 " })).toBe("p1");
    expect(bookLinkedPinId({ pinId: "" })).toBeNull();
    expect(bookLinkedPinId(null)).toBeNull();
    expect(withBookPinLink({ source: "pdf" }, "p1")).toEqual({ source: "pdf", pinId: "p1" });
    expect(withBookPinLink({ source: "pdf", pinId: "p1" }, null)).toEqual({ source: "pdf" });
    const books = [
      { id: "a", metadata: { pinId: "p1" } },
      { id: "b", metadata: {} },
      { id: "c", metadata: { pinId: "p2" } },
    ];
    expect(booksLinkedToPin(books, "p1").map((b) => b.id)).toEqual(["a"]);
    expect(booksLinkedToPin(books, "")).toEqual([]);
  });

  it("parses Supabase Storage URLs only", () => {
    expect(storageObjectFromUrl(`${STORAGE}/uploads/rm22/a%20b.pdf?t=1`)).toEqual({
      bucket: "talisbooks-assets",
      path: "uploads/rm22/a b.pdf",
    });
    expect(storageObjectFromUrl("/talisbooks/templates/rm22/products/t-dome.jpg")).toBeNull();
    expect(storageObjectFromUrl(`${STORAGE}/../secrets`)).toBeNull();
    expect(storageObjectFromUrl(42)).toBeNull();
  });

  it("keeps files that another eBook still uses", () => {
    const refs = storageObjectsToRemove({
      deletingValues: [
        { coverImageUrl: `${STORAGE}/own/cover.webp`, gallery: [`${STORAGE}/shared/photo.webp`] },
        [`${STORAGE}/own/cover.webp`],
      ],
      keptValues: [{ coverImageUrl: `${STORAGE}/shared/photo.webp` }],
    });
    expect(refs).toEqual([{ bucket: "talisbooks-assets", path: "own/cover.webp" }]);
    expect(groupStorageObjectsByBucket(refs).get("talisbooks-assets")).toEqual(["own/cover.webp"]);
  });
});

describe("deleteEbooksLinkedToPin", () => {
  it("deletes only the eBooks linked to that PIN, their files, and a TEB link to them", async () => {
    const { deleteEbooksLinkedToPin } = await vi.importActual<
      typeof import("@/lib/talispros/mapsite-pin-ebooks-service")
    >("@/lib/talispros/mapsite-pin-ebooks-service");
    const fake = fakeSupabase({
      talisbooks_books: [
        {
          id: "pin-book",
          slug: "rm22-nine-hour-walk",
          title: "Nine Hour Walk",
          mapsite_id: "m1",
          fast_code: "rm22",
          metadata: { pinId: "p1", coverImageUrl: `${STORAGE}/uploads/nhw/cover.webp`, shared: `${STORAGE}/shared/a.webp` },
        },
        {
          id: "home-book",
          slug: "rm22-ralf-meyer",
          title: "Ralf Meyer",
          mapsite_id: "m1",
          fast_code: "rm22",
          metadata: { coverImageUrl: `${STORAGE}/shared/a.webp` },
        },
        {
          id: "other-pin-book",
          slug: "rm22-other",
          title: "Other",
          mapsite_id: "m1",
          fast_code: "rm22",
          metadata: { pinId: "p2" },
        },
      ],
      talisbooks_images: [{ book_id: "pin-book", url: `${STORAGE}/uploads/nhw/page-1.webp` }],
      talisbooks_book_media: [],
      talisbooks_book_assets: [{ book_id: "pin-book", url: `${STORAGE}/uploads/nhw/book.pdf` }],
      mapsites: [{ id: "m1", teb_url: "/talisbooks/viewer/rm22-nine-hour-walk" }],
      mapsite_owner_customizations: [
        { mapsite_id: "m1", bookshelf_order: ["home-book", "pin-book", "other-pin-book"] },
      ],
    });

    const result = await deleteEbooksLinkedToPin(fake.client as never, {
      mapsiteId: "m1",
      fastCode: "RM22",
      pinId: "p1",
    });

    expect(result).toEqual({ ok: true, deletedBookIds: ["pin-book"], removedFiles: 3 });
    expect(fake.tables.talisbooks_books.map((b) => b.id).sort()).toEqual(["home-book", "other-pin-book"]);
    expect(fake.tables.talisbooks_images).toEqual([]);
    expect(fake.tables.mapsites[0].teb_url).toBeNull();
    expect(fake.tables.mapsite_owner_customizations[0].bookshelf_order).toEqual([
      "home-book",
      "other-pin-book",
    ]);
    expect(fake.removed).toEqual([
      {
        bucket: "talisbooks-assets",
        paths: ["uploads/nhw/cover.webp", "uploads/nhw/page-1.webp", "uploads/nhw/book.pdf"],
      },
    ]);
  });

  it("does nothing when no eBook is linked to the PIN", async () => {
    const { deleteEbooksLinkedToPin } = await vi.importActual<
      typeof import("@/lib/talispros/mapsite-pin-ebooks-service")
    >("@/lib/talispros/mapsite-pin-ebooks-service");
    const fake = fakeSupabase({
      talisbooks_books: [{ id: "home-book", slug: "s", title: "t", mapsite_id: "m1", fast_code: "rm22", metadata: {} }],
    });
    const result = await deleteEbooksLinkedToPin(fake.client as never, {
      mapsiteId: "m1",
      fastCode: "rm22",
      pinId: "p1",
    });
    expect(result).toEqual({ ok: true, deletedBookIds: [], removedFiles: 0 });
    expect(fake.log.filter((line) => line.startsWith("delete"))).toEqual([]);
    expect(fake.removed).toEqual([]);
  });

  it("never touches a same-FAST-Code eBook that belongs to another Mapsite", async () => {
    const { deleteEbooksLinkedToPin } = await vi.importActual<
      typeof import("@/lib/talispros/mapsite-pin-ebooks-service")
    >("@/lib/talispros/mapsite-pin-ebooks-service");
    const fake = fakeSupabase({
      talisbooks_books: [
        { id: "foreign", slug: "f", title: "F", mapsite_id: "m2", fast_code: "rm22", metadata: { pinId: "p1" } },
      ],
    });
    const result = await deleteEbooksLinkedToPin(fake.client as never, {
      mapsiteId: "m1",
      fastCode: "rm22",
      pinId: "p1",
    });
    expect(result).toEqual({ ok: true, deletedBookIds: [], removedFiles: 0 });
    expect(fake.tables.talisbooks_books).toHaveLength(1);
  });
});

describe("Home PIN: edit instead of delete (Ralf, Nov 28)", () => {
  const read = (path: string) => readFileSync(resolve(path), "utf8");

  it("shows the Home PIN row with Edit Home PIN and no delete control", () => {
    const panel = read("components/talispros/mapsite/MapSitePinDashboard.tsx");
    const homeRow = panel.slice(
      panel.indexOf('data-testid="pin-home-row"'),
      panel.indexOf("dashboard.pins.length === 0", panel.indexOf('data-testid="pin-home-row"')),
    );
    expect(homeRow).toContain("d.editHomePin");
    expect(homeRow).toContain("onEditHomePin");
    expect(homeRow).not.toContain("removePin");
    expect(homeRow).not.toContain("d.delete");
  });

  it("opens Unlink & Move PINs for the Home PIN from the PIN Dashboard", () => {
    const app = read("components/talispros/mapsite/MapSiteApplication.tsx");
    expect(app).toMatch(/onEditHomePin=\{\s*canMovePins[\s\S]*?setPinMoveMode\(true\)/);
    expect(app).toMatch(/closeDashboardPanel\(\);\s*onEditHomePin\(\);/);
  });

  it("has matching EN and DE copy without em-dashes or a Mapsite trademark", () => {
    const keys = [
      "homePin",
      "homePinNote",
      "editHomePin",
      "pinEbook",
      "pinEbookNone",
      "pinEbookChip",
      "pinEbookSaved",
      "pinEbookCleared",
      "deleteEbookNote",
      "confirmDeleteWithEbook",
      "deletedWithEbook",
    ] as const;
    for (const key of keys) {
      for (const text of [en.mapsite.pinDashboard[key], de.mapsite.pinDashboard[key]]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text).not.toContain("—");
        expect(text).not.toMatch(/Mapsite™|FAST Code™/);
      }
    }
    expect(en.mapsite.pinDashboard.pinEbookChip).toContain("{title}");
    expect(de.mapsite.pinDashboard.pinEbookChip).toContain("{title}");
  });
});

const svc = vi.hoisted(() => ({
  pin: { value: { id: "p1" } as { id: string } | null },
  ebooks: vi.fn(),
  order: [] as string[],
}));

vi.mock("@/lib/talispros/mapsite-pin-ebooks-service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/talispros/mapsite-pin-ebooks-service")>();
  return { ...actual, deleteEbooksLinkedToPin: (...args: unknown[]) => svc.ebooks(...args) };
});

vi.mock("@/lib/supabaseAdmin", () => {
  const client = {
    from: (table: string) => {
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        maybeSingle: async () => ({ data: svc.pin.value, error: null }),
        delete: () => {
          svc.order.push(`delete ${table}`);
          return builder;
        },
        then: (fn: (value: { data: unknown; error: null }) => unknown) =>
          Promise.resolve({ data: [{ id: "p1" }], error: null }).then(fn),
      };
      return builder;
    },
  };
  return {
    getSupabaseAdmin: () => client,
    isSupabaseAdminConfigured: () => true,
  };
});

vi.mock("@/lib/supabaseClient", () => ({ getSupabaseReadClient: () => null }));

describe("deleteAdditionalPinRecord", () => {
  beforeEach(() => {
    svc.pin.value = { id: "p1" };
    svc.order.length = 0;
    svc.ebooks.mockReset();
  });

  it("deletes the linked eBooks first, then the PIN", async () => {
    const { deleteAdditionalPinRecord } = await import("@/lib/talispros/mapsite-additional-pins-service");
    svc.ebooks.mockImplementation(async () => {
      svc.order.push("delete ebooks");
      return { ok: true, deletedBookIds: ["b1"], removedFiles: 2 };
    });
    const result = await deleteAdditionalPinRecord({ mapsiteId: "m1", pinId: "p1", fastCode: "rm22" });
    expect(result.error).toBeUndefined();
    expect(result.deletedEbooks).toBe(1);
    expect(svc.ebooks).toHaveBeenCalledWith(expect.anything(), {
      mapsiteId: "m1",
      fastCode: "rm22",
      pinId: "p1",
    });
    expect(svc.order).toEqual(["delete ebooks", "delete mapsite_additional_pins"]);
  });

  it("keeps the PIN when its eBook cannot be deleted, so a retry still finds it", async () => {
    const { deleteAdditionalPinRecord } = await import("@/lib/talispros/mapsite-additional-pins-service");
    svc.ebooks.mockResolvedValue({ ok: false, error: "Could not delete the eBook linked to this PIN." });
    const result = await deleteAdditionalPinRecord({ mapsiteId: "m1", pinId: "p1" });
    expect(result.error).toMatch(/eBook/);
    expect(svc.order).toEqual([]);
  });

  it("refuses a PIN that is not on this Mapsite without touching eBooks", async () => {
    const { deleteAdditionalPinRecord } = await import("@/lib/talispros/mapsite-additional-pins-service");
    svc.pin.value = null;
    const result = await deleteAdditionalPinRecord({ mapsiteId: "m1", pinId: "home" });
    expect(result.error).toMatch(/not found/);
    expect(svc.ebooks).not.toHaveBeenCalled();
    expect(svc.order).toEqual([]);
  });
});
