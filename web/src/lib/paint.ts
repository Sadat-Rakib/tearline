// Painted stand-ins for the landing page's photos, drawn on a canvas in the browser.
// Used when the photos can't load (a blocked host, an offline preview), so the torn-sky
// effect and the image cards still have something real to show.

type Key = "sky" | "skySmall" | "painting" | "statues" | "night" | "avatars" | "browser";

const cache = new Map<Key, string>();

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvas(width: number, height: number) {
  const node = document.createElement("canvas");
  node.width = width;
  node.height = height;
  return [node, node.getContext("2d")!] as const;
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(alpha)));
  g.addColorStop(1, color.replace("A", "0"));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function grain(c: CanvasRenderingContext2D, w: number, h: number, amount: number, random: () => number) {
  const data = c.getImageData(0, 0, w, h);
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (random() - 0.5) * amount;
    data.data[i] += n;
    data.data[i + 1] += n;
    data.data[i + 2] += n;
  }
  c.putImageData(data, 0, 0);
}

function sky(w: number, h: number) {
  const [node, c] = canvas(w, h);
  const random = rng(7);
  const base = c.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#2f73c9");
  base.addColorStop(0.55, "#6fa6e3");
  base.addColorStop(1, "#cfe2f5");
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  // Cumulus banks: many soft white puffs, denser toward the bottom.
  for (let i = 0; i < 260; i++) {
    const y = h * (0.25 + 0.75 * Math.pow(random(), 0.6));
    const x = random() * w;
    const r = (0.03 + random() * 0.09) * w;
    glow(c, x, y, r, "rgba(255,255,255,A)", 0.16 + random() * 0.22);
    glow(c, x + r * 0.2, y + r * 0.25, r * 0.8, "rgba(160,180,210,A)", 0.05);
  }
  grain(c, w, h, 10, random);
  return node;
}

function painting(w: number, h: number) {
  const [node, c] = canvas(w, h);
  const random = rng(11);
  const base = c.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, "#2a1c12");
  base.addColorStop(0.5, "#5b3a20");
  base.addColorStop(1, "#1d140d");
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.46, h * 0.42, w * 0.42, "rgba(236,186,110,A)", 0.55);
  glow(c, w * 0.6, h * 0.3, w * 0.2, "rgba(255,226,170,A)", 0.45);
  glow(c, w * 0.25, h * 0.75, w * 0.3, "rgba(120,52,30,A)", 0.5);
  // Brushwork: short translucent strokes.
  for (let i = 0; i < 900; i++) {
    const x = random() * w;
    const y = random() * h;
    c.strokeStyle = `rgba(${200 + random() * 55},${140 + random() * 70},${80 + random() * 60},${0.04 + random() * 0.06})`;
    c.lineWidth = 2 + random() * 8;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + (random() - 0.5) * 80, y + (random() - 0.5) * 40, x + (random() - 0.5) * 140, y + (random() - 0.5) * 60);
    c.stroke();
  }
  grain(c, w, h, 14, random);
  return node;
}

function night(w: number, h: number) {
  const [node, c] = canvas(w, h);
  const random = rng(5);
  const base = c.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#050914");
  base.addColorStop(1, "#14244a");
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.7, h * 0.4, w * 0.35, "rgba(70,90,170,A)", 0.25);
  for (let i = 0; i < 900; i++) {
    const r = random() < 0.95 ? 0.5 + random() * 1.1 : 1.6 + random() * 1.4;
    c.fillStyle = `rgba(255,${235 + random() * 20},${210 + random() * 45},${0.4 + random() * 0.6})`;
    c.beginPath();
    c.arc(random() * w, random() * h, r, 0, Math.PI * 2);
    c.fill();
  }
  return node;
}

function statues(w: number, h: number) {
  const [node, c] = canvas(w, h);
  const random = rng(3);
  const base = c.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#9fb8d4");
  base.addColorStop(1, "#e9e3d8");
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  // Three marble busts as stacked soft forms.
  [0.22, 0.5, 0.78].forEach((x, i) => {
    const cx = w * x;
    const top = h * (0.28 + (i % 2) * 0.06);
    glow(c, cx + w * 0.03, h * 0.98, w * 0.16, "rgba(80,70,60,A)", 0.25);
    const body = c.createLinearGradient(cx - w * 0.12, 0, cx + w * 0.12, 0);
    body.addColorStop(0, "#cfc8bd");
    body.addColorStop(0.45, "#f6f2ea");
    body.addColorStop(1, "#a9a196");
    c.fillStyle = body;
    c.beginPath();
    c.ellipse(cx, h, w * 0.13, h * 0.42, 0, Math.PI, 0);
    c.fill();
    c.beginPath();
    c.ellipse(cx, top, w * 0.055, h * 0.1, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(cx - w * 0.028, top + h * 0.06, w * 0.056, h * 0.14);
  });
  grain(c, w, h, 10, random);
  return node;
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

// An open browser window showing a clean page as Markdown, for under the torn sky.
function browser(w: number, h: number) {
  const [node, c] = canvas(w, h);
  const random = rng(17);
  const ground = c.createLinearGradient(0, 0, w, h);
  ground.addColorStop(0, "#e9eef7");
  ground.addColorStop(1, "#d7e1f0");
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.5, h * 0.45, w * 0.45, "rgba(255,255,255,A)", 0.7);

  const x = w * 0.08, y = h * 0.1, bw = w * 0.84, bh = h * 0.84, r = 18;
  c.save();
  c.shadowColor = "rgba(20,30,60,0.28)";
  c.shadowBlur = 60;
  c.shadowOffsetY = 24;
  c.fillStyle = "#ffffff";
  rounded(c, x, y, bw, bh, r);
  c.fill();
  c.restore();
  c.save();
  rounded(c, x, y, bw, bh, r);
  c.clip();

  // Title bar, tabs and address bar.
  c.fillStyle = "#eef0f3";
  c.fillRect(x, y, bw, 96);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x + 32 + i * 24, y + 26, 7, 0, Math.PI * 2);
    c.fill();
  });
  c.fillStyle = "#ffffff";
  rounded(c, x + 120, y + 10, 260, 34, 10);
  c.fill();
  c.fillStyle = "#2b8bf2";
  c.fillRect(x + 136, y + 22, 12, 12);
  c.fillStyle = "#9aa1ad";
  c.fillRect(x + 158, y + 24, 150, 8);
  c.fillStyle = "#dfe2e7";
  rounded(c, x + 392, y + 16, 200, 26, 8);
  c.fill();
  c.fillStyle = "#ffffff";
  rounded(c, x + 24, y + 54, bw - 48, 32, 16);
  c.fill();
  c.fillStyle = "#3aa76d";
  c.beginPath();
  c.arc(x + 46, y + 70, 6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#7b7f8a";
  c.font = "500 17px ui-monospace, Menlo, monospace";
  c.fillText("https://", x + 62, y + 76);
  c.fillStyle = "#b9bec7";
  c.fillRect(x + 140, y + 66, 260, 9);

  // Page: a sidebar of results and a page read as Markdown.
  const top = y + 96;
  c.fillStyle = "#f7f8fa";
  c.fillRect(x, top, bw * 0.3, bh - 96);
  for (let i = 0; i < 6; i++) {
    const ry = top + 34 + i * 92;
    c.fillStyle = i === 1 ? "#e6f1fe" : "#ffffff";
    rounded(c, x + 22, ry, bw * 0.3 - 44, 74, 10);
    c.fill();
    c.fillStyle = i === 1 ? "#2b8bf2" : "#c9ced6";
    c.fillRect(x + 40, ry + 18, (bw * 0.3 - 90) * (0.6 + random() * 0.35), 10);
    c.fillStyle = "#dfe2e7";
    c.fillRect(x + 40, ry + 38, (bw * 0.3 - 90) * 0.9, 7);
    c.fillRect(x + 40, ry + 52, (bw * 0.3 - 90) * (0.4 + random() * 0.4), 7);
  }
  const px = x + bw * 0.3 + 64, pw = bw * 0.7 - 128;
  let py = top + 56;
  c.fillStyle = "#c3c8d0";
  c.font = "600 30px ui-monospace, Menlo, monospace";
  c.fillText("#", px, py + 26);
  c.fillStyle = "#14161c";
  c.fillRect(px + 34, py + 4, pw * 0.55, 26);
  py += 70;
  for (let block = 0; block < 3; block++) {
    const lines = 3 + Math.floor(random() * 2);
    for (let i = 0; i < lines; i++) {
      c.fillStyle = "#cfd3da";
      c.fillRect(px, py, pw * (i === lines - 1 ? 0.45 + random() * 0.3 : 0.88 + random() * 0.12), 10);
      py += 24;
    }
    py += 22;
    if (block === 0) {
      c.fillStyle = "#14161c";
      rounded(c, px, py, pw, 110, 10);
      c.fill();
      ["#7cc4ff", "#c9a2ff", "#9be59b"].forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(px + 24, py + 24 + i * 24, pw * (0.25 + random() * 0.4), 9);
      });
      py += 140;
    }
    if (block === 1) {
      c.fillStyle = "#c3c8d0";
      c.font = "600 24px ui-monospace, Menlo, monospace";
      c.fillText("##", px, py + 18);
      c.fillStyle = "#383c45";
      c.fillRect(px + 40, py + 2, pw * 0.38, 18);
      py += 48;
    }
  }
  c.restore();
  grain(c, w, h, 6, random);
  return node;
}

function avatars(size: number) {
  const [node, c] = canvas(size, size);
  const half = size / 2;
  const tones = [
    ["#e8b98f", "#3a2a1e"],
    ["#c98d62", "#14161c"],
    ["#f0cfb0", "#7a4b2a"],
    ["#a86a45", "#2b2b2b"],
  ];
  tones.forEach(([skin, hair], i) => {
    const x = (i % 2) * half;
    const y = Math.floor(i / 2) * half;
    c.fillStyle = ["#cfe0f3", "#e9ddcf", "#dfe6d6", "#e6d8e6"][i];
    c.fillRect(x, y, half, half);
    c.fillStyle = hair;
    c.beginPath();
    c.arc(x + half / 2, y + half * 0.48, half * 0.26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = skin;
    c.beginPath();
    c.arc(x + half / 2, y + half * 0.52, half * 0.21, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(x + half / 2, y + half * 1.02, half * 0.34, half * 0.28, 0, Math.PI, 0);
    c.fill();
  });
  return node;
}

export function painted(key: Key): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const node =
    key === "sky" ? sky(1600, 1000)
    : key === "skySmall" ? sky(480, 300)
    : key === "painting" ? painting(1400, 1000)
    : key === "night" ? night(1600, 700)
    : key === "statues" ? statues(1000, 1000)
    : key === "browser" ? browser(1600, 1000)
    : avatars(200);
  const url = node.toDataURL("image/jpeg", 0.86);
  cache.set(key, url);
  return url;
}
