// 将 Obsidian Excalidraw 画稿（Excalidraw/*.excalidraw.md 内嵌 JSON）渲染为简洁矢量 SVG。
// 用法: node /tmp/excalidraw_svg.mjs <repo-root>
const fs = require('fs');
const path = require('path');
const root = process.argv[2] || process.cwd();
const dir = path.join(root, 'Excalidraw');
const outDir = path.join(root, 'imgs');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = "Helvetica, Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";
const LH = 1.25;

function textWidth(line, fs_) {
  let w = 0;
  for (const ch of line) w += /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? fs_ : fs_ * 0.6;
  return w;
}

function render(doc) {
  const els = doc.elements.filter((e) => !e.isDeleted && e.type !== 'frame');
  const byId = new Map(els.map((e) => [e.id, e]));
  const parts = [];
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const grow = (x, y) => {
    box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y);
    box.x1 = Math.max(box.x1, x); box.y1 = Math.max(box.y1, y);
  };
  const strokeAttrs = (e) => {
    let a = ` stroke="${e.strokeColor}" stroke-width="${e.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;
    if (e.strokeStyle === 'dashed') a += ` stroke-dasharray="${e.strokeWidth * 8} ${e.strokeWidth * 4}"`;
    if (e.strokeStyle === 'dotted') a += ` stroke-dasharray="${e.strokeWidth} ${e.strokeWidth * 4}"`;
    if (e.opacity != null && e.opacity < 100) a += ` opacity="${e.opacity / 100}"`;
    return a;
  };
  const fillAttr = (e) => (e.backgroundColor && e.backgroundColor !== 'transparent' ? ` fill="${e.backgroundColor}"` : ' fill="none"');
  const arrowHead = (tip, from, e, size) => {
    const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
    const spread = 0.46;
    const p1 = [tip[0] - size * Math.cos(ang - spread), tip[1] - size * Math.sin(ang - spread)];
    const p2 = [tip[0] - size * Math.cos(ang + spread), tip[1] - size * Math.sin(ang + spread)];
    return `<path d="M${p1[0]},${p1[1]} L${tip[0]},${tip[1]} L${p2[0]},${p2[1]}" fill="none"${strokeAttrs(e)}/>`;
  };
  for (const e of els) {
    const sw = e.strokeWidth || 1;
    if (e.type === 'rectangle' || e.type === 'ellipse' || e.type === 'diamond') {
      const { x, y, width: w, height: h } = e;
      grow(x, y); grow(x + w, y + h);
      const attrs = fillAttr(e) + strokeAttrs(e);
      if (e.type === 'rectangle') {
        const rx = e.roundness ? Math.min(12, Math.min(w, h) * 0.2) : 0;
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"${attrs}/>`);
      } else if (e.type === 'ellipse') {
        parts.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"${attrs}/>`);
      } else {
        parts.push(`<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}"${attrs}/>`);
      }
    } else if (e.type === 'line' || e.type === 'arrow') {
      const pts = (e.points || []).map(([px, py]) => [e.x + px, e.y + py]);
      if (pts.length < 2) continue;
      pts.forEach(([x, y]) => grow(x, y));
      const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + y).join(' ');
      parts.push(`<path d="${d}" fill="none"${strokeAttrs(e)}/>`);
      const size = Math.max(12, sw * 5);
      if (e.type === 'arrow') {
        if (e.endArrowhead === 'arrow' || e.endArrowhead == null) {
          parts.push(arrowHead(pts[pts.length - 1], pts[pts.length - 2], e, size));
        }
        if (e.startArrowhead === 'arrow') parts.push(arrowHead(pts[0], pts[1], e, size));
      }
    } else if (e.type === 'text') {
      const fs_ = e.fontSize || 20;
      const lines = String(e.text || '').split('\n');
      const lh = fs_ * LH;
      const totalH = lines.length * lh;
      let anchor = 'start', tx = e.x, ty = e.y;
      const cont = e.containerId ? byId.get(e.containerId) : null;
      if (cont) {
        anchor = 'middle';
        tx = cont.x + cont.width / 2;
        ty = cont.y + cont.height / 2 - totalH / 2;
        grow(cont.x, cont.y); grow(cont.x + cont.width, cont.y + cont.height);
      } else {
        const w = Math.max(...lines.map((l) => textWidth(l, fs_)));
        if (e.textAlign === 'center') { anchor = 'middle'; tx = e.x + w / 2; }
        else if (e.textAlign === 'right') { anchor = 'end'; tx = e.x + w; }
        grow(e.x, e.y); grow(e.x + w, e.y + totalH);
      }
      const color = e.strokeColor || '#1e1e1e';
      const op = e.opacity != null && e.opacity < 100 ? ` opacity="${e.opacity / 100}"` : '';
      const spans = lines.map((l, i) => `<tspan x="${tx}" y="${ty + fs_ * 0.8 + i * lh}">${esc(l)}</tspan>`).join('');
      parts.push(`<text font-family="${FONT}" font-size="${fs_}" fill="${color}" text-anchor="${anchor}"${op}>${spans}</text>`);
    }
  }
  const pad = 24;
  const x = Math.floor(box.x0 - pad), y = Math.floor(box.y0 - pad);
  const w = Math.ceil(box.x1 - box.x0 + pad * 2), h = Math.ceil(box.y1 - box.y0 + pad * 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">\n<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff"/>\n${parts.join('\n')}\n</svg>\n`;
}

for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.excalidraw.md'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const m = src.match(/## Drawing\n```json\n([\s\S]*?)\n```/);
  if (!m) { console.log('skip(no json):', f); continue; }
  const svg = render(JSON.parse(m[1]));
  const out = path.join(outDir, f.replace(/\.excalidraw\.md$/, '.svg'));
  fs.writeFileSync(out, svg);
  console.log('wrote', path.relative(root, out), svg.length, 'bytes');
}