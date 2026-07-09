import sharp from "sharp";
import fs from "fs";

async function analyze(path) {
  const buf = await fs.promises.readFile(path);
  const base = sharp(buf).rotate();
  const meta = await base.metadata();
  const TARGET_WIDTH = 220;
  const targetHeight = Math.max(1, Math.round((meta.height / meta.width) * TARGET_WIDTH));
  const { data, info } = await base
    .resize({ width: TARGET_WIDTH, height: targetHeight, fit: "fill" })
    .toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const bodyMask = new Uint8Array(width * height);
  let bodyCount = 0, coreCount = 0, darkCount = 0;
  const yVals = [];
  const allY = [];
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const idx = (row * width + col) * channels;
      const r = data[idx], g = data[idx+1], b = data[idx+2];
      const y = 0.299*r+0.587*g+0.114*b;
      allY.push(y);
      const cb = 128 - 0.168736*r - 0.331264*g + 0.5*b;
      const cr = 128 + 0.5*r - 0.418688*g - 0.081312*b;
      const bodyRule = y > cb && cr > cb && Math.abs(cb-cr) >= 18 && r > g && g >= b*0.55;
      const coreRule = r > 205 && g > 165 && b < 175 && (r-b) > 55;
      if (bodyRule) { bodyMask[row*width+col] = 1; bodyCount++; yVals.push(y); }
      if (coreRule) coreCount++;
      if (y < 50) darkCount++;
    }
  }
  const total = width*height;
  const mean = yVals.reduce((a,b)=>a+b,0)/(yVals.length||1);
  const variance = yVals.reduce((a,v)=>a+(v-mean)**2,0)/(yVals.length||1);

  let rowTransitions = 0, rowsWithFire = 0;
  for (let row = 0; row < height; row++) {
    let prev = 0, rowHasFire = false, rowTrans = 0;
    for (let col = 0; col < width; col++) {
      const v = bodyMask[row*width+col];
      if (v) rowHasFire = true;
      if (col > 0 && v !== prev) rowTrans++;
      prev = v;
    }
    if (rowHasFire) { rowsWithFire++; rowTransitions += rowTrans; }
  }
  let colTransitions = 0, colsWithFire = 0;
  for (let col = 0; col < width; col++) {
    let prev = 0, colHasFire = false, colTrans = 0;
    for (let row = 0; row < height; row++) {
      const v = bodyMask[row*width+col];
      if (v) colHasFire = true;
      if (row > 0 && v !== prev) colTrans++;
      prev = v;
    }
    if (colHasFire) { colsWithFire++; colTransitions += colTrans; }
  }
  const rowDensity = rowTransitions / (rowsWithFire || 1);
  const colDensity = colTransitions / (colsWithFire || 1);
  const globalMean = allY.reduce((a,b)=>a+b,0)/allY.length;
  const globalVar = allY.reduce((a,v)=>a+(v-globalMean)**2,0)/allY.length;

  console.log(path.split('/').pop().padEnd(20), JSON.stringify({
    bodyRatio: +(bodyCount/total).toFixed(4),
    coreRatio: +(coreCount/total).toFixed(4),
    fireVar: +variance.toFixed(0),
    rowDensity: +rowDensity.toFixed(2),
    colDensity: +colDensity.toFixed(2),
    darkRatio: +(darkCount/total).toFixed(3),
    globalStd: +Math.sqrt(globalVar).toFixed(1),
  }));
}

const files = ["fire1.jpg","fire2_campfire.jpg","wildfire.jpg","orange_hoodie.jpg","red_tshirts.jpg","traffic_cone.jpg","smoke1.jpg"];
for (const f of files) await analyze("/tmp/"+f);

console.log("--- extra clothing samples ---");
for (const f of ["orange_bg_couple.jpg","orange_sweater.jpg","firefighter_jackets.jpg"]) await analyze("/tmp/"+f);
