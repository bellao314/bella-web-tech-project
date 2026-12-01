import { Router } from "express";
import { db } from "../prisma/db.ts";
import { calculateDistanceInMiles, formatDistance } from "../services/google-maps.service.js";
import { getVendorKeywords } from "../services/recommendations.service.js";

const router = Router();

const CITY_COORDINATES = {
  "St. Louis, MO": { lat: 38.6270, lng: -90.1994 },
  "Clayton, MO": { lat: 38.6533, lng: -90.3323 },
  "Richmond Heights, MO": { lat: 38.6320, lng: -90.3292 },
  "University City, MO": { lat: 38.6559, lng: -90.3098 },
  "Maplewood, MO": { lat: 38.6117, lng: -90.3228 },
  "Webster Groves, MO": { lat: 38.5926, lng: -90.3556 },
  "Kirkwood, MO": { lat: 38.5834, lng: -90.4067 },
  "Affton, MO": { lat: 38.5528, lng: -90.3242 },
  "Creve Coeur, MO": { lat: 38.6703, lng: -90.4939 },
  "Ballwin, MO": { lat: 38.5953, lng: -90.5467 },
  "Ellisville, MO": { lat: 38.5937, lng: -90.5898 },
  "Chesterfield, MO": { lat: 38.6631, lng: -90.5772 },
  "Florissant, MO": { lat: 38.7992, lng: -90.3237 },
  "Fenton, MO": { lat: 38.5445, lng: -90.4456 },
  "Arnold, MO": { lat: 38.4328, lng: -90.3776 },
  "St. Charles, MO": { lat: 38.7881, lng: -90.4974 },
  "St. Peters, MO": { lat: 38.7992, lng: -90.6264 },
  "O'Fallon, MO": { lat: 38.7509, lng: -90.6998 },
  "Lake St. Louis, MO": { lat: 38.7962, lng: -90.7853 },
  "Wentzville, MO": { lat: 38.8109, lng: -90.8540 },
  "High Ridge, MO": { lat: 38.4656, lng: -90.5282 },
  "Edwardsville, IL": { lat: 38.8114, lng: -89.9532 },
  "Collinsville, IL": { lat: 38.6703, lng: -89.9845 },
  "Belleville, IL": { lat: 38.5201, lng: -89.9840 },
  "Alton, IL": { lat: 38.8906, lng: -90.1843 },
  "Troy, MO": { lat: 38.9792, lng: -90.9818 },
  "Columbia, MO": { lat: 38.9517, lng: -92.3341 },
  "Farmington, MO": { lat: 37.7801, lng: -90.4218 },
};

export const vendorBrandingStore = new Map();

export function isLocationExpired(location) {
  if (!location?.expiresAt) return false;
  const exp = new Date(location.expiresAt).getTime();
  return Number.isFinite(exp) && exp <= Date.now();
}

export function formatVendor(vendor, userCoords = null) {
  const id = Number(vendor.id);
  const storedBranding = vendorBrandingStore.get(id) || {};
  const logo = vendor.logo || vendor.logoUrl || storedBranding.logo || null;
  const banner = vendor.banner || vendor.bannerUrl || vendor.headerImage || storedBranding.banner || null;
  const base = CITY_COORDINATES[vendor.city] || { lat: 38.6270, lng: -90.1994 };
  const latOffset = (((id * 17) % 40) - 20) * 0.0012;
  const lngOffset = (((id * 31) % 40) - 20) * 0.0012;

  const activeLocation = vendor.location && !isLocationExpired(vendor.location) ? vendor.location : null;
  const lat = activeLocation?.latitude != null
    ? Number(activeLocation.latitude)
    : Number((base.lat + latOffset).toFixed(6));
  const lng = activeLocation?.longitude != null
    ? Number(activeLocation.longitude)
    : Number((base.lng + lngOffset).toFixed(6));

  let distance = null;
  let distanceInMiles = null;
  if (
    userCoords &&
    Number.isFinite(Number(userCoords.lat)) &&
    Number.isFinite(Number(userCoords.lng)) &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    distanceInMiles = calculateDistanceInMiles(userCoords.lat, userCoords.lng, lat, lng);
    distance = formatDistance(distanceInMiles);
  }

  return {
    id: vendor.id,
    name: vendor.name,
    type: vendor.type,
    city: vendor.city,
    email: vendor.email,
    phone: vendor.phone,
    website: vendor.website,
    logo,
    banner,
    latitude: lat,
    longitude: lng,
    location: {
      lat,
      lng,
      latitude: lat,
      longitude: lng,
    },
    distance,
    distanceInMiles,
    keywords: Array.isArray(vendor.keywords) && vendor.keywords.length > 0 ? vendor.keywords : getVendorKeywords(vendor),
    hours: activeLocation?.hours || "10:00 AM – 6:00 PM",
    ...(activeLocation?.address ? { address: activeLocation.address } : {}),
    ...(activeLocation?.expiresAt ? { expiresAt: activeLocation.expiresAt } : {}),
  };
}

export async function fetchVendorsWithLocations() {
  let rawVendors = [];
  try {
    rawVendors = (await db.orm.public.Vendor.include("location").all()) || [];
  } catch {
    try {
      rawVendors = (await db.orm.public.Vendor.all()) || [];
      try {
        const rawLocations = (await db.orm.public.Location.select("id", "vendorId", "latitude", "longitude").all()) || [];
        const locByVendorId = new Map(rawLocations.map((loc) => [Number(loc.vendorId), loc]));
        rawVendors = rawVendors.map((v) => ({
          ...v,
          location: locByVendorId.get(Number(v.id)) || null,
        }));
      } catch {
        // Location table/columns unavailable; formatVendor falls back to CITY_COORDINATES
      }
    } catch {
      rawVendors = [];
    }
  }

  // Remove expired vendor locations from the database
  for (const v of rawVendors) {
    if (v.location && isLocationExpired(v.location)) {
      try {
        await db.orm.public.Location.where({ id: v.location.id }).delete();
      } catch {
        // Ignore DB cleanup errors in offline/test mode
      }
      v.location = null;
    }
  }

  return rawVendors;
}

router.get("/", async (req, res, next) => {
  try {
    const rawVendors = await fetchVendorsWithLocations();

    const lat = req.query.lat != null && req.query.lat !== "" ? Number(req.query.lat) : null;
    const lng = req.query.lng != null && req.query.lng !== "" ? Number(req.query.lng) : null;
    const userCoords = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;

    let vendors = rawVendors.map((v) => formatVendor(v, userCoords));
    if (userCoords) {
      vendors.sort((a, b) => {
        const distA = a.distanceInMiles != null ? a.distanceInMiles : Infinity;
        const distB = b.distanceInMiles != null ? b.distanceInMiles : Infinity;
        return distA - distB;
      });
    }

    return res.json({ vendors });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid vendor ID." });
    }

    let rawVendor = null;
    try {
      rawVendor = await db.orm.public.Vendor.where({ id }).include("location").first();
    } catch {
      rawVendor = null;
    }

    if (!rawVendor) {
      return res.status(404).json({ error: "Vendor not found." });
    }

    return res.json({ vendor: formatVendor(rawVendor) });
  } catch (error) {
    next(error);
  }
});

// PUT /api/vendors/:id/branding - Update vendor branding (logo & banner)
router.put("/:id/branding", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid vendor ID." });
    }
    const { logo, banner } = req.body || {};
    const existing = vendorBrandingStore.get(id) || {};
    const dbUpdate = {
      ...(logo !== undefined ? { logo: typeof logo === "string" ? logo : null } : {}),
      ...(banner !== undefined ? { banner: typeof banner === "string" ? banner : null } : {}),
    };
    const updated = {
      ...existing,
      ...dbUpdate,
    };
    vendorBrandingStore.set(id, updated);

    if (Object.keys(dbUpdate).length > 0) {
      try {
        await db.orm.public.Vendor.where({ id }).update(dbUpdate);
      } catch {
        // Fallback to in-memory store when DB is unavailable or mocked
      }
    }

    return res.json({
      success: true,
      vendorId: id,
      branding: updated,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/vendors/:id/branding - Get vendor branding
router.get("/:id/branding", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: "Invalid vendor ID." });
    }
    let vendor = null;
    try {
      vendor = await db.orm.public.Vendor.where({ id }).first();
    } catch {
      // Fallback to in-memory store when DB is unavailable or mocked
    }
    const branding = vendorBrandingStore.get(id) || { logo: null, banner: null };
    return res.json({
      vendorId: id,
      logo: vendor?.logo !== undefined ? vendor.logo : (branding.logo ?? null),
      banner: vendor?.banner !== undefined ? vendor.banner : (branding.banner ?? null),
    });
  } catch (error) {
    next(error);
  }
});

export default router;

