// Run from the repository root with npm run render:brand.
const fs = require("node:fs/promises");
const sharp = require("sharp");
const shapes = require("../app/chat-shapes.json");
const rows = shapes.find(s => s.name === "Banded sphere").art.split("\n");
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

async function main() {
  const sphere = rows.map((row, y) => [...row].map((ch,x) => ch === " " ? "" :
    `<text x="${714+x*7.3}" y="${142+y*15}">${escape(ch)}</text>`).join("")).join("\n");
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <g font-family="Helvetica Neue, Helvetica, Arial, sans-serif">
      <text x="78" y="316" font-size="115" font-weight="bold" letter-spacing="-6" fill="#f3f3f1">ChatJEV</text>
      <text x="84" y="376" font-size="30" fill="#c8cdc8">One word at a time.</text>
    </g>
    <text x="84" y="550" font-family="monospace" font-size="20" fill="#a9b6ad">chatjev.app</text>
    <g font-family="monospace" font-size="13" fill="#d1e2d4">${sphere}</g>
  </svg>`;
  await sharp("design/social/atmosphere.jpg").composite([{input:Buffer.from(overlay)}]).png().toFile("public/chatjev-social.png");

  // Echo the sphere’s bright diagonal bands at a resolution readable in a tab.
  const dots = [];
  for (let y=0;y<9;y++) for(let x=0;x<9;x++) {
    const sample = rows[Math.round(y*(rows.length-1)/8)][Math.round(x*49/8)] ?? " ";
    if(sample===" ")continue;
    const strong="@#%x".includes(sample);
    dots.push(`<circle cx="${8+x*6}" cy="${8+y*6}" r="${strong?3:1.65}" fill="${strong?"#deede1":"#899e91"}"/>`);
  }
  const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#111514"/>${dots.join("")}</svg>`;
  await fs.writeFile("public/favicon.svg",icon);
  await sharp(Buffer.from(icon)).resize(180,180).png().toFile("public/apple-touch-icon.png");
  const images=await Promise.all([16,32,48].map(n=>sharp(Buffer.from(icon)).resize(n,n).png().toBuffer()));
  const dir=Buffer.alloc(6+16*images.length);
  dir.writeUInt16LE(1,2);dir.writeUInt16LE(images.length,4);
  let offset=dir.length;
  images.forEach((png,i)=>{const at=6+16*i;dir[at]=dir[at+1]=[16,32,48][i];dir.writeUInt16LE(1,at+4);dir.writeUInt16LE(32,at+6);dir.writeUInt32LE(png.length,at+8);dir.writeUInt32LE(offset,at+12);offset+=png.length});
  await fs.writeFile("public/favicon.ico",Buffer.concat([dir,...images]));
}
main().catch(e=>{console.error(e);process.exitCode=1});
