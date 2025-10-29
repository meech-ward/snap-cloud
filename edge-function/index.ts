import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { Hono } from "npm:hono";
import { createClient } from "npm:@supabase/supabase-js@2";
const app = new Hono();
const supabase = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
function generateSVG(data, backgroundColor, textColor) {
  const OFFSET = 5000;
  const SPACING_RATIO = 5 / 6;
  const sortedData = [
    ...data
  ].sort((a, b)=>a.z - b.z);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const textElements = sortedData.map((item)=>{
    const fontSize = (item.z + 100) / 2;
    const x = item.x * fontSize * SPACING_RATIO + OFFSET;
    const y = item.y * -fontSize * SPACING_RATIO + OFFSET;
    minX = Math.min(minX, x - fontSize);
    maxX = Math.max(maxX, x + fontSize);
    minY = Math.min(minY, y - fontSize);
    maxY = Math.max(maxY, y + fontSize);
    const escapedChar = item.character.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fontSize.toFixed(2)}" fill="${textColor}" font-family="monospace, 'Courier New', Courier" text-anchor="middle" dominant-baseline="middle">${escapedChar}</text>`;
  }).join("\n    ");
  const padding = 200;
  const canvasMinX = minX - padding;
  const canvasMinY = minY - padding;
  const canvasWidth = maxX - minX + padding * 2;
  const canvasHeight = maxY - minY + padding * 2;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${Math.ceil(canvasWidth)}" height="${Math.ceil(canvasHeight)}" viewBox="${canvasMinX} ${canvasMinY} ${canvasWidth} ${canvasHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect x="${canvasMinX}" y="${canvasMinY}" width="${canvasWidth}" height="${canvasHeight}" fill="${backgroundColor}"/>
  <g>
    ${textElements}
  </g>
</svg>`;
}
app.post("*", async (c)=>{
  const requestId = crypto.randomUUID();
  try {
    const { drawing_id } = await c.req.json();
    if (!drawing_id) {
      return c.json({
        success: false,
        error: "drawing_id is required"
      }, 400);
    }
    // Query database
    const { data, error } = await supabase.from("positions").select("*").eq("drawing_id", drawing_id).order("created_at", {
      ascending: true
    }).limit(10000);
    if (error) {
      return c.json({
        success: false,
        error: error.message
      }, 500);
    }
    if (!data?.length) {
      return c.json({
        success: false,
        error: "No data found"
      }, 404);
    }
    console.log(`[${requestId}] Generating SVG for ${data.length} characters`);
    // Generate and upload SVG
    const svg = generateSVG(data, "#1a1a1a", "white");
    const imageBuffer = new TextEncoder().encode(svg);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `${data[0]?.user_id || "anonymous"}/${drawing_id}_${timestamp}.svg`;
    const { error: uploadError } = await supabase.storage.from("images").upload(filename, imageBuffer, {
      contentType: "image/svg+xml",
      cacheControl: "3600",
      upsert: false
    });
    if (uploadError) {
      return c.json({
        success: false,
        error: uploadError.message
      }, 500);
    }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(filename);
    console.log(`[${requestId}] Success! ${publicUrl}`);
    return c.json({
      success: true,
      publicUrl,
      characterCount: data.length
    });
  } catch (error) {
    return c.json({
      success: false,
      error: error.message
    }, 500);
  }
});
app.all("*", (c)=>c.json({
    success: false,
    error: "Only POST requests are supported"
  }, 405));
Deno.serve(app.fetch);
