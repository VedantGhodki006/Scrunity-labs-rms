/**
 * A rupee coin turning over a sea, in ordered dither: every cell is either a highlight,
 * a shadow or empty, and an 8×8 Bayer matrix decides which. The panel's colour shows through.
 */

export type SceneState = {
  /** Seconds. Moves the water. */
  time: number;
  /** Radians around the vertical axis. */
  angle: number;
  /** Where the light is, from -1 to 1 on both axes. */
  lightX: number;
  lightY: number;
  /** 0 is an empty panel, 1 the whole picture. */
  reveal: number;
};

const BAYER = (() => {
  let matrix = [[0]];
  while (matrix.length < 8) {
    const n = matrix.length;
    matrix = Array.from({ length: n * 2 }, (_, y) =>
      Array.from({ length: n * 2 }, (_, x) => 4 * matrix[y % n][x % n] + [[0, 2], [3, 1]][y < n ? 0 : 1][x < n ? 0 : 1]),
    );
  }
  return Float32Array.from(matrix.flat(), (value) => (value + 0.5) / 64);
})();

const RELIEF = 160;
const THICKNESS = 0.1;

/** The coin's face as a height map: a raised edge and a ₹, blurred a little so it catches light. */
function drawRelief(): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = RELIEF;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const heights = new Float32Array(RELIEF * RELIEF);
  if (!context) return heights;
  context.translate(RELIEF / 2, RELIEF / 2);
  context.scale(RELIEF / 2, RELIEF / 2);
  context.strokeStyle = "#fff";
  context.lineWidth = 0.09;
  context.beginPath();
  context.arc(0, 0, 0.88, 0, Math.PI * 2);
  context.stroke();
  // Drawn as strokes, so it doesn't depend on a font having the sign.
  context.lineWidth = 0.13;
  context.beginPath();
  context.moveTo(-0.36, -0.48);
  context.lineTo(0.38, -0.48);
  context.moveTo(-0.36, -0.2);
  context.lineTo(0.38, -0.2);
  context.moveTo(-0.36, -0.48);
  context.lineTo(-0.12, -0.48);
  context.bezierCurveTo(0.26, -0.48, 0.26, 0.08, -0.12, 0.08);
  context.lineTo(-0.34, 0.08);
  context.lineTo(0.2, 0.58);
  context.stroke();

  const { data } = context.getImageData(0, 0, RELIEF, RELIEF);
  for (let y = 1; y < RELIEF - 1; y++) {
    for (let x = 1; x < RELIEF - 1; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += data[((y + dy) * RELIEF + x + dx) * 4 + 3];
      heights[y * RELIEF + x] = sum / (9 * 255);
    }
  }
  return heights;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function createCoinScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const relief = drawRelief();
  let image: ImageData | null = null;
  let pixels = new Uint32Array(0);
  // Written as bytes, so the order is right on any machine.
  const [LIGHT, DARK] = new Uint32Array(new Uint8Array([255, 255, 255, 255, 0, 20, 90, 110]).buffer);

  function resize(columns: number, rows: number) {
    if (!context || columns < 1 || rows < 1) return;
    canvas.width = columns;
    canvas.height = rows;
    image = context.createImageData(columns, rows);
    pixels = new Uint32Array(image.data.buffer);
  }

  function render({ time, angle, lightX, lightY, reveal }: SceneState) {
    if (!context || !image) return;
    const { width, height } = image;
    const radius = Math.min(width * 0.3, height * 0.27);
    const centerX = width / 2;
    const centerY = height * 0.4 + Math.sin(time * 0.9) * radius * 0.04;
    const horizon = height * 0.72;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const facing = cos < 0 ? -1 : 1;

    // Towards the light, as a unit vector. Screen y points down.
    const length = Math.hypot(lightX, lightY - 0.5, 0.9);
    const lx = lightX / length;
    const ly = (lightY - 0.5) / length;
    const lz = 0.9 / length;

    /** Brightness of the coin at a point, in radii from its centre, or -1 beside it. */
    const coin = (x: number, y: number): number => {
      if (x * x + y * y > 1.05) return -1;
      if (Math.abs(cos) > 0.001) {
        const z = (facing * THICKNESS - x * sin) / cos;
        const u = x * cos - z * sin;
        if (u * u + y * y <= 1) {
          // Flipped on the back, so the ₹ always reads the right way round.
          const column = clamp(Math.round((u * facing * 0.5 + 0.5) * RELIEF), 1, RELIEF - 2);
          const row = clamp(Math.round((y * 0.5 + 0.5) * RELIEF), 1, RELIEF - 2);
          const at = row * RELIEF + column;
          const slopeU = (relief[at + 1] - relief[at - 1]) * -1.6 * facing;
          const slopeV = (relief[at + RELIEF] - relief[at - RELIEF]) * -1.6;
          const nx = slopeU * cos + facing * sin;
          const nz = -slopeU * sin + facing * cos;
          const size = Math.hypot(slopeU, slopeV, 1);
          const diffuse = Math.max(0, (nx * lx + slopeV * ly + nz * lz) / size);
          // A band of glare that sweeps across as the coin turns.
          const glare = Math.max(0, 1 - Math.abs(x * 0.8 + y * 0.6 + sin * 1.8 - lightX * 0.5) * 3.2);
          return 0.03 + diffuse * 0.32 + relief[at] * 0.55 + glare * 0.2;
        }
      }
      if (Math.abs(sin) < 0.001 || y * y > 1) return -1;
      const half = Math.sqrt(1 - y * y);
      const u = sin > 0 ? -half : half; // The side of the rim nearest the viewer.
      const z = (x * cos - u) / sin;
      if (Math.abs(x * sin + z * cos) > THICKNESS) return -1;
      const ridge = Math.sin(Math.atan2(y, u) * 60) > 0 ? 0.22 : 0;
      return 0.18 + ridge + Math.max(0, u * cos * lx + y * ly - u * sin * lz) * 0.45;
    };

    for (let row = 0; row < height; row++) {
      const depth = (row - horizon) / (height - horizon);
      for (let column = 0; column < width; column++) {
        // -1 to 1: below zero is shadow, above zero highlight.
        let tone: number;
        const x = (column - centerX) / radius;
        if (depth < 0) {
          tone = coin(x, (row - centerY) / radius);
          if (tone < 0) {
            // Rings of light spreading from the coin, fading out.
            const distance = Math.hypot(x, (row - centerY) / radius);
            const ring = Math.sin(distance * 7 - time * 1.1 + Math.sin(x * 1.3 + time * 0.3) * 0.7);
            tone = ring * 0.2 * Math.exp(-(distance - 1) * 0.55) - 0.1 * (1 + depth);
          } else tone = Math.max(0.02, tone);
        } else {
          // Rows get further apart towards the viewer.
          const far = 1 / (depth + 0.12);
          const wave =
            Math.sin(far * 5 + time * 1.5 + Math.sin(x * 2 + time * 0.5) * 0.9) * 0.6 +
            Math.sin(far * 9 - time * 1.1 + x * 3.2) * 0.4;
          tone = wave * 0.3 - 0.2;
          // The coin upside down in the water, broken up by the waves.
          const mirrored = (horizon - (row - horizon) * 2.2 - centerY) / radius;
          const reflection = coin(x + wave * (0.05 + depth * 0.22), mirrored);
          if (reflection > 0) tone += reflection * (0.75 - depth * 0.45) + 0.1;
        }

        const threshold = BAYER[(row & 7) * 8 + (column & 7)];
        // The picture develops from the middle outwards.
        const shown = clamp(reveal * 2.6 - Math.hypot(x, (row - centerY) / radius) * 0.45, 0, 1);
        const strength = Math.abs(tone) * shown;
        pixels[row * width + column] = strength > threshold ? (tone > 0 ? LIGHT : DARK) : 0;
      }
    }
    context.putImageData(image, 0, 0);
  }

  return { resize, render };
}
