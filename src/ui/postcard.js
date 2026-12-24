// A postcard of a boss fight to keep or send to friends: the freed page as it looks right now, framed on paper
// with the grade, the time and the parries. Made on this device and saved or shared from it; nothing is uploaded.
import { fmtTime } from "./screens.js";
import { KANJI } from "../kanji.js";

export async function makePostcard(stage, def, r) {
  stage.render();
  const shot = stage.renderer.domElement;
  const W = 1200,
    H = 800;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#f7ecd6";
  g.fillRect(0, 0, W, H);
  // paper speckle
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(120,90,50,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  // the picture, cropped to fill its frame
  const fx = 40,
    fy = 40,
    fw = W - 80,
    fh = 560;
  const sa = shot.width / shot.height,
    fa = fw / fh;
  let sw = shot.width,
    sh = shot.height,
    sx = 0,
    sy = 0;
  if (sa > fa) ((sw = sh * fa), (sx = (shot.width - sw) / 2));
  else ((sh = sw / fa), (sy = (shot.height - sh) / 2));
  g.save();
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowBlur = 18;
  g.shadowOffsetY = 6;
  g.fillStyle = "#fff";
  g.fillRect(fx - 10, fy - 10, fw + 20, fh + 20);
  g.restore();
  g.drawImage(shot, sx, sy, sw, sh, fx, fy, fw, fh);
  // one brush stroke under the picture
  g.fillStyle = "#2c1f2e";
  g.beginPath();
  g.moveTo(48, 627);
  g.quadraticCurveTo(500, 614, 1010, 622);
  g.lineTo(980, 625);
  g.lineTo(1040, 627);
  g.quadraticCurveTo(500, 622, 50, 634);
  g.fill();
  await document.fonts.ready;
  g.fillStyle = "#2c1f2e";
  g.font = '60px "Zen Antique", serif';
  g.fillText(def.name, 48, 690);
  g.font = '28px "Zen Antique", serif';
  g.fillStyle = "#5a4650";
  g.fillText("Papertale · a page restored", 50, 740);
  g.textAlign = "right";
  g.font = "600 44px Fredoka, sans-serif";
  g.fillStyle = "#c8402f";
  g.fillText(r.grade, W - 48, 680);
  g.font = "500 28px Fredoka, sans-serif";
  g.fillStyle = "#2c1f2e";
  g.fillText(`${fmtTime(r.time)} · ${r.parries} parries · best chain ×${r.best} · ${r.hits} hits`, W - 48, 735);
  // the seal pressed on its corner
  const signs = KANJI.pages[def.id] || KANJI.title;
  await document.fonts.load('44px "Yuji Boku"', signs);
  g.save();
  g.translate(W - 112, 560 - 44 * signs.length);
  g.rotate(-0.04);
  g.fillStyle = "#c8402f";
  g.fillRect(0, 0, 60, 48 * signs.length + 14);
  g.fillStyle = "#fff3df";
  g.textAlign = "center";
  g.font = '44px "Yuji Boku", serif';
  [...signs].forEach((c, i) => g.fillText(c, 30, 46 + i * 48));
  g.restore();
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  const name = `papertale-${def.id}.png`;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Papertale" });
      return "shared";
    } catch {
      /* fall through to a download */
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "saved";
}
