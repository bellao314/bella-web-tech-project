import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: null }));
vi.mock("../prisma/db.ts", () => ({ get db() { return state.db; } }));

const { default: vendorsRouter, fetchVendorsWithLocations, formatVendor, vendorBrandingStore } = await import("../routes/vendors.js");

function response() {
  return { statusCode: 200, body: undefined, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}

function route(path, method) {
  return vendorsRouter.stack
    .filter((layer) => layer.route?.path === path)
    .flatMap((layer) => layer.route.stack)
    .find((layer) => layer.method === method).handle;
}

beforeEach(() => {
  vendorBrandingStore.clear();
  state.db = { orm: { public: { Vendor: { include: vi.fn(() => ({ all: vi.fn().mockResolvedValue([]) })), where: vi.fn(() => ({ include() { return this; }, first: vi.fn().mockResolvedValue(null) })) } } } };
});

describe("vendor formatting and routes", () => {
  it("uses precise location coordinates and calculates distance when user coordinates exist", () => {
    const formatted = formatVendor({ id: 3, name: "Cart", type: "food truck", city: "St. Louis, MO", location: { latitude: "38.627", longitude: "-90.199" } }, { lat: 38.627, lng: -90.199 });
    expect(formatted).toMatchObject({ latitude: 38.627, longitude: -90.199, distance: "0.1 mi", distanceInMiles: 0 });
  });

  it("updates and retrieves stored branding", async () => {
    const putRes = response();
    await route("/:id/branding", "put")({ params: { id: "12" }, body: { logo: "logo.png", banner: "banner.jpg" } }, putRes, vi.fn());
    expect(putRes.body).toEqual({ success: true, vendorId: 12, branding: { logo: "logo.png", banner: "banner.jpg" } });

    const getRes = response();
    await route("/:id/branding", "get")({ params: { id: "12" } }, getRes, vi.fn());
    expect(getRes.body).toEqual({ vendorId: 12, logo: "logo.png", banner: "banner.jpg" });
  });

  it("rejects invalid vendor identifiers", async () => {
    const res = response();
    await route("/:id", "get")({ params: { id: "not-a-number" } }, res, vi.fn());
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/invalid vendor id/i);
  });

  it("sorts listed vendors by distance when latitude and longitude are supplied", async () => {
    const raw = [
      { id: 1, name: "Far", type: "food truck", city: "St. Louis, MO", location: { latitude: 39, longitude: -90.2 } },
      { id: 2, name: "Near", type: "food truck", city: "St. Louis, MO", location: { latitude: 38.628, longitude: -90.199 } },
    ];
    state.db.orm.public.Vendor.include.mockReturnValue({ all: vi.fn().mockResolvedValue(raw) });
    const res = response();
    await route("/", "get")({ query: { lat: "38.627", lng: "-90.199" } }, res, vi.fn());
    expect(res.body.vendors.map((vendor) => vendor.name)).toEqual(["Near", "Far"]);
  });

  it("falls back to separate location records and clears expired locations", async () => {
    const staleLocation = { id: 90, vendorId: 7, latitude: "38.6", longitude: "-90.2", expiresAt: new Date(Date.now() - 1_000).toISOString() };
    const deleteLocation = vi.fn().mockResolvedValue({});
    state.db = {
      orm: { public: {
        Vendor: {
          include: vi.fn(() => { throw new Error("relations unavailable"); }),
          all: vi.fn().mockResolvedValue([{ id: 7, name: "Expired Cart", city: "St. Louis, MO" }]),
        },
        Location: {
          select: vi.fn(() => ({ all: vi.fn().mockResolvedValue([staleLocation]) })),
          where: vi.fn(() => ({ delete: deleteLocation })),
        },
      } },
    };

    await expect(fetchVendorsWithLocations()).resolves.toEqual([
      expect.objectContaining({ id: 7, location: null }),
    ]);
    expect(deleteLocation).toHaveBeenCalledOnce();
  });

  it("returns a formatted vendor for a valid ID and reports missing vendors", async () => {
    const rawVendor = { id: 31, name: "Coffee Cart", type: "food truck", city: "St. Louis, MO" };
    state.db.orm.public.Vendor.where.mockReturnValue({
      include: vi.fn(() => ({ first: vi.fn().mockResolvedValue(rawVendor) })),
    });
    const found = response();
    await route("/:id", "get")({ params: { id: "31" } }, found, vi.fn());
    expect(found.body.vendor).toMatchObject({ id: 31, name: "Coffee Cart" });

    state.db.orm.public.Vendor.where.mockReturnValue({
      include: vi.fn(() => ({ first: vi.fn().mockResolvedValue(null) })),
    });
    const missing = response();
    await route("/:id", "get")({ params: { id: "32" } }, missing, vi.fn());
    expect(missing.statusCode).toBe(404);
  });
});
