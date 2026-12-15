const WIDTH = 1050;
const HEIGHT = 700;
const GROUND = 638;

type Point = readonly [number, number];

// These outlines split the tent photograph along the fly seam.
const fly: Point[] = [[0, 0], [1050, 0], [1050, 349], [779, 191], [651, 161], [527, 169], [369, 172], [278, 264], [90, 517], [0, 576]];
const body: Point[] = [[0, 560], [86, 485], [274, 229], [367, 135], [527, 132], [653, 124], [780, 154], [1050, 325], [1050, 700], [0, 700]];
const floor: Point[] = [[20, 570], [301, 461], [715, 487], [999, 525], [1034, 566], [691, 656], [20, 597]];

function phase(progress: number, from: number, to: number) {
  const fraction = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return fraction * fraction * (3 - 2 * fraction);
}

function paint(
  ctx: CanvasRenderingContext2D, image: HTMLImageElement, opacity: number,
  { width = 1, height = 1, offset = 0, outline }: {
    width?: number; height?: number; offset?: number; outline?: Point[];
  } = {},
) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(WIDTH / 2, GROUND + offset);
  ctx.scale(width, height);
  ctx.translate(-WIDTH / 2, -GROUND);
  if (outline) {
    ctx.beginPath();
    outline.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

function raisePoles(ctx: CanvasRenderingContext2D, spread: number, rise: number, opacity: number) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = "round";

  for (const [left, right, endY, peak, laidY] of [[60, 966, 552, 27, 583], [267, 695, 638, -25, 597]]) {
    const x = (point: number) => WIDTH / 2 + (point - WIDTH / 2) * spread;
    ctx.beginPath();
    const leftY = laidY + (574 - laidY) * rise;
    const rightY = laidY - 18 + (endY - laidY + 18) * rise;
    ctx.moveTo(x(left), leftY);
    ctx.bezierCurveTo(
      x(left + 135), laidY - 6 + (peak - laidY + 6) * rise,
      x(right - 135), laidY - 12 + (peak - laidY + 12) * rise,
      x(right), rightY,
    );
    ctx.strokeStyle = "#282b26";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = "#73796a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw the setup in either direction from a single tent texture. */
export function drawTentPitch(canvas: HTMLCanvasElement, image: HTMLImageElement, progress: number) {
  const ctx = canvas.getContext("2d");
  const drawSetup = progress < 1 && image.complete && image.naturalWidth > 0;
  canvas.toggleAttribute("data-pitched", progress === 1);
  canvas.toggleAttribute("data-pitching", !!ctx && drawSetup);
  if (!ctx || !drawSetup) return;

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.translate(WIDTH, 0);
  ctx.scale(-1, 1);

  const spread = 0.54 + 0.46 * phase(progress, 0, 0.33);
  const poles = phase(progress, 0.17, 0.57);
  const fabric = phase(progress, 0.48, 0.78);
  const cover = phase(progress, 0.71, 0.97);
  paint(ctx, image, 1 - fabric, { width: spread, height: 0.46, outline: floor });
  raisePoles(ctx, spread, poles, 1 - cover);
  paint(ctx, image, Math.min(1, fabric * 1.8), { height: 0.22 + 0.78 * fabric, outline: body });
  paint(ctx, image, cover, { offset: -58 * (1 - cover), outline: fly });
  ctx.restore();
}
