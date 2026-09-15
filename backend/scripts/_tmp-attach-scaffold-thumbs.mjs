/**
 * One-off: attach topic-appropriate thumbnails/banners to active DRAFT scaffolds.
 * Uploads to Bunny Storage; stores storage keys if CDN serves them, else Unsplash https URLs.
 */
import "dotenv/config";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { max: 1 });

const BUNNY_ZONE = process.env.BUNNY_STORAGE_ZONE_NAME;
const BUNNY_API_KEY = process.env.BUNNY_STORAGE_API_KEY;
const BUNNY_REGION = (process.env.BUNNY_STORAGE_REGION || "").toLowerCase();
const CDN_CANDIDATES = [
  process.env.BUNNY_CDN_HOSTNAME,
  "grotutor.b-cdn.net",
  "grotutor-production.b-cdn.net",
].filter(Boolean);

function storageBaseUrl() {
  const prefix = BUNNY_REGION ? `${BUNNY_REGION}.` : "";
  return `https://${prefix}storage.bunnycdn.com`;
}

async function downloadImage(url) {
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "grotutor-scaffold-thumbs/1.0" },
  });
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function uploadToBunny(buffer, key, contentType) {
  if (!BUNNY_ZONE || !BUNNY_API_KEY) {
    throw new Error("Missing BUNNY_STORAGE_ZONE_NAME or BUNNY_STORAGE_API_KEY");
  }
  const url = `${storageBaseUrl()}/${BUNNY_ZONE}/${key}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      AccessKey: BUNNY_API_KEY,
      "Content-Type": contentType,
    },
    body: buffer,
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Bunny upload failed (${response.status}): ${body}`);
  }
}

async function probeCdnServes(key) {
  const results = [];
  for (const host of [...new Set(CDN_CANDIDATES)]) {
    const url = `https://${host}/${key}`;
    try {
      const res = await fetch(url, { method: "GET", redirect: "follow" });
      const ct = res.headers.get("content-type") || "";
      const ok =
        res.ok &&
        (ct.startsWith("image/") || ct.includes("octet-stream") || ct.includes("jpeg"));
      results.push({ host, status: res.status, ct, ok });
      if (ok) return { workingHost: host, results };
    } catch (e) {
      results.push({ host, status: 0, ct: "", ok: false, error: e.message });
    }
  }
  return { workingHost: null, results };
}

function topicKey(title) {
  const t = title.toLowerCase();
  if (/\b(data science|analytics|pandas|sql)\b/.test(t)) return "data-science";
  if (/\b(machine learning|ml)\b/.test(t)) return "ml";
  if (/\b(deep learning|neural|dl)\b/.test(t)) return "dl";
  if (/\b(generative|llm|gpt|genai)\b/.test(t)) return "genai";
  if (/\b(ai|artificial intelligence)\b/.test(t)) return "ai";
  if (/\bkubernetes|k8s\b/.test(t)) return "k8s";
  if (/\bdevops|ci\/cd|pipeline\b/.test(t)) return "devops";
  if (/\baws|cloud|azure|gcp\b/.test(t)) return "cloud";
  if (/\breact|frontend|next\.?js\b/.test(t)) return "react";
  if (/\bnode|backend|express\b/.test(t)) return "node";
  if (/\bpython\b/.test(t)) return "python";
  if (/\bjavascript|typescript|js\b/.test(t)) return "js";
  if (/\bfull[- ]?stack\b/.test(t)) return "fullstack";
  if (/\bdata eng|etl|spark\b/.test(t)) return "data-eng";
  if (/\bcoding|algorithm|dsa\b/.test(t)) return "coding";
  return "learning";
}

// Curated Unsplash Source URLs (16:9-ish via w/h params). Distinct per topic.
const TOPIC_IMAGES = {
  "data-science": {
    thumb:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  ml: {
    thumb:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  dl: {
    thumb:
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  genai: {
    thumb:
      "https://images.unsplash.com/photo-1717501218385-55bc642ca0c0?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1717501218385-55bc642ca0c0?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  ai: {
    thumb:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  k8s: {
    thumb:
      "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  devops: {
    thumb:
      "https://images.unsplash.com/photo-1618401471353-b98afeed4f8a?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1618401471353-b98afeed4f8a?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  cloud: {
    thumb:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  react: {
    thumb:
      "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  node: {
    thumb:
      "https://images.unsplash.com/photo-1627398242454-45a1465c2479?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1627398242454-45a1465c2479?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  python: {
    thumb:
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  js: {
    thumb:
      "https://images.unsplash.com/photo-1579468118864-1b9ea3c0b9c2?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1579468118864-1b9ea3c0b9c2?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  fullstack: {
    thumb:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  "data-eng": {
    thumb:
      "https://images.unsplash.com/photo-1518186285589-2f7649de83e0?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1518186285589-2f7649de83e0?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  coding: {
    thumb:
      "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1920&h=800&q=80",
  },
  learning: {
    thumb:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1280&h=720&q=80",
    banner:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1920&h=800&q=80",
  },
};

function usableThumbnail(value, cdnWorks) {
  if (!value) return false;
  if (value.startsWith("http://") || value.startsWith("https://")) return true;
  // Bare storage keys only render when Pull Zone serves them.
  return Boolean(cdnWorks);
}

async function main() {
  console.log("CDN candidates:", [...new Set(CDN_CANDIDATES)].join(", "));
  console.log("Storage:", `${storageBaseUrl()}/${BUNNY_ZONE}`);

  // Probe upload + CDN before bulk work.
  const probeKey = `images/batch/scaffolds/_probe/${Date.now()}.jpg`;
  let bunnyUploadOk = false;
  let workingCdnHost = null;
  let storeMode = "unsplash"; // 'key' | 'unsplash'

  try {
    const probeBuf = await downloadImage(TOPIC_IMAGES.learning.thumb);
    await uploadToBunny(probeBuf, probeKey, "image/jpeg");
    bunnyUploadOk = true;
    console.log("Bunny upload probe: OK", probeKey);
    const probe = await probeCdnServes(probeKey);
    console.log("CDN probe results:", JSON.stringify(probe.results, null, 2));
    workingCdnHost = probe.workingHost;
    if (workingCdnHost) {
      storeMode = "key";
      console.log(`CDN serves files via https://${workingCdnHost}/`);
      const current = process.env.BUNNY_CDN_HOSTNAME || "";
      if (current !== workingCdnHost) {
        console.log(
          `NOTE: BUNNY_CDN_HOSTNAME is "${current}" — should be "${workingCdnHost}"`,
        );
      }
    } else {
      console.log("CDN does not serve uploaded files — will store Unsplash https URLs.");
    }
  } catch (e) {
    console.warn("Bunny upload/CDN probe failed:", e.message);
    console.log("Falling back to Unsplash https URLs only.");
  }

  const rows = await sql`
    select batch_id, title, delivery_mode, thumbnail, banner_image
    from batches
    where is_deleted = false
      and status = 'DRAFT'
    order by delivery_mode, title
  `;

  console.log(`Found ${rows.length} active DRAFT batches`);
  const byMode = {};
  for (const r of rows) byMode[r.delivery_mode] = (byMode[r.delivery_mode] || 0) + 1;
  console.log("by mode:", byMode);

  let updated = 0;
  let skipped = 0;
  let uploadFails = 0;
  const summary = [];

  for (const row of rows) {
    if (
      usableThumbnail(row.thumbnail, Boolean(workingCdnHost)) &&
      usableThumbnail(row.banner_image, Boolean(workingCdnHost))
    ) {
      skipped += 1;
      summary.push({
        title: row.title,
        mode: row.delivery_mode,
        action: "skip-already-usable",
      });
      continue;
    }

    const topic = topicKey(row.title);
    const imgs = TOPIC_IMAGES[topic] || TOPIC_IMAGES.learning;
    let thumbValue = imgs.thumb;
    let bannerValue = imgs.banner;
    let storedAs = "unsplash";

    if (bunnyUploadOk) {
      try {
        const thumbBuf = await downloadImage(imgs.thumb);
        const bannerBuf = await downloadImage(imgs.banner);
        const thumbKey = `images/batch/scaffolds/${row.batch_id}/thumbnail.jpg`;
        const bannerKey = `images/batch/scaffolds/${row.batch_id}/banner.jpg`;
        await uploadToBunny(thumbBuf, thumbKey, "image/jpeg");
        await uploadToBunny(bannerBuf, bannerKey, "image/jpeg");
        if (storeMode === "key" && workingCdnHost) {
          thumbValue = thumbKey;
          bannerValue = bannerKey;
          storedAs = "key";
        } else {
          // Upload succeeded but CDN broken — keep Unsplash for immediate UI.
          storedAs = "unsplash-after-upload";
        }
      } catch (e) {
        uploadFails += 1;
        console.warn(`Upload failed for ${row.title}:`, e.message);
        storedAs = "unsplash-upload-failed";
      }
    }

    await sql`
      update batches
      set thumbnail = ${thumbValue},
          banner_image = ${bannerValue},
          updated_at = now()
      where batch_id = ${row.batch_id}
    `;
    updated += 1;
    summary.push({
      title: row.title,
      mode: row.delivery_mode,
      topic,
      storedAs,
      thumbPreview: String(thumbValue).slice(0, 72),
    });
    console.log(
      `[${updated}/${rows.length}] ${row.delivery_mode} ${row.title} → ${storedAs} (${topic})`,
    );
  }

  const verify = await sql`
    select delivery_mode,
           count(*)::int as total,
           count(thumbnail)::int as with_thumb,
           count(banner_image)::int as with_banner,
           count(*) filter (where thumbnail like 'http%')::int as http_thumbs,
           count(*) filter (where thumbnail is not null and thumbnail not like 'http%')::int as key_thumbs
    from batches
    where is_deleted = false and status = 'DRAFT'
    group by delivery_mode
    order by delivery_mode
  `;

  const missing = await sql`
    select batch_id, title, delivery_mode
    from batches
    where is_deleted = false and status = 'DRAFT' and thumbnail is null
  `;

  console.log("\n=== RESULT ===");
  console.log({
    bunnyUploadOk,
    workingCdnHost,
    storeMode,
    updated,
    skipped,
    uploadFails,
    verify,
    missingCount: missing.length,
    missing,
  });

  await sql.end();
}

main().catch(async (e) => {
  console.error(e);
  try {
    await sql.end();
  } catch {}
  process.exit(1);
});
