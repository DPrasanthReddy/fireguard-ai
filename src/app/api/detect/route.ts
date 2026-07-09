import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { incidents, alerts } from "@/db/schema";
import { detectFireSmoke } from "@/lib/detection";
import { extensionFromMime, saveAnnotatedImage, saveUploadedImage } from "@/lib/storage";

export const runtime = "nodejs";

// Camera frames are sampled every few seconds. To avoid flooding the
// database with a duplicate incident per frame while a fire is still
// burning in view, we only open a NEW incident if the last active incident
// of the same label/source is older than this cooldown window.
const CAMERA_COOLDOWN_MS = 25_000;

function buildAlertMessage(label: "fire" | "smoke", confidence: number, source: string) {
  const pct = (confidence * 100).toFixed(1);
  const sourceLabel = source === "camera" ? "live camera feed" : "uploaded image";
  if (label === "fire") {
    return `Fire detected on ${sourceLabel} with ${pct}% confidence. Emergency response recommended.`;
  }
  return `Smoke detected on ${sourceLabel} with ${pct}% confidence. Investigate the area immediately.`;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("image");
    const source = (formData.get("source") as string) === "camera" ? "camera" : "upload";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await detectFireSmoke(buffer);

    const extension = extensionFromMime(file.type);
    const imagePath = await saveUploadedImage(buffer, extension);

    let annotatedImagePath: string | null = null;
    if (result.annotatedImage) {
      annotatedImagePath = await saveAnnotatedImage(result.annotatedImage);
    }

    let incidentCreated = false;
    let incidentRecord: typeof incidents.$inferSelect | null = null;
    let duplicateOfIncidentId: number | null = null;

    if (result.label === "fire" || result.label === "smoke") {
      if (source === "camera") {
        const cooldownStart = new Date(Date.now() - CAMERA_COOLDOWN_MS);
        const [recent] = await db
          .select()
          .from(incidents)
          .where(
            and(
              eq(incidents.source, "camera"),
              eq(incidents.label, result.label),
              eq(incidents.status, "active"),
              gt(incidents.createdAt, cooldownStart),
            ),
          )
          .orderBy(desc(incidents.createdAt))
          .limit(1);

        if (recent) {
          duplicateOfIncidentId = recent.id;
        }
      }

      if (!duplicateOfIncidentId) {
        const [created] = await db
          .insert(incidents)
          .values({
            label: result.label,
            confidence: result.confidence,
            imagePath,
            annotatedImagePath,
            source,
            status: "active",
            fireRatio: result.fireRatio,
            smokeRatio: result.smokeRatio,
            coreRatio: result.coreRatio,
            details: {
              luminanceVariance: result.luminanceVariance,
              boundingBox: result.boundingBox,
            },
          })
          .returning();

        incidentRecord = created;
        incidentCreated = true;

        await db.insert(alerts).values({
          incidentId: created.id,
          type: result.label,
          message: buildAlertMessage(result.label, result.confidence, source),
          channel: "system+email-sim",
        });

        // Simulated email alert (kept server-side, logged for demo purposes).
        // eslint-disable-next-line no-console
        console.log(
          `[ALERT SIMULATION] Email sent to control-room@fireguard.demo -> ${buildAlertMessage(result.label, result.confidence, source)}`,
        );
      }
    }

    return NextResponse.json({
      label: result.label,
      confidence: result.confidence,
      fireRatio: result.fireRatio,
      smokeRatio: result.smokeRatio,
      coreRatio: result.coreRatio,
      boundingBox: result.boundingBox,
      imagePath,
      annotatedImagePath,
      incidentCreated,
      incident: incidentRecord,
      duplicateOfIncidentId,
    });
  } catch (error) {
    console.error("Detection error", error);
    return NextResponse.json({ error: "Detection failed" }, { status: 500 });
  }
}
