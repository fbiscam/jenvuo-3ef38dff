import { useEffect, useRef } from "react";

type Palette = { blue: string; red: string; neutral: string };
type Draw = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
  palette: Palette,
) => void;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function DotCanvas({ className, draw, testId }: { className: string; draw: Draw; testId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const palette: Palette = { blue: "#1f44e0", red: "#e23a32", neutral: "#a3a3a3" };
    let width = 0;
    let height = 0;
    let frame = 0;
    let onScreen = true;

    const readColors = () => {
      const styles = getComputedStyle(canvas);
      palette.blue = styles.getPropertyValue("--dot-blue").trim() || palette.blue;
      palette.red = styles.getPropertyValue("--dot-red").trim() || palette.red;
      palette.neutral = styles.getPropertyValue("--dot-neutral").trim() || palette.neutral;
    };

    const paint = (time: number) => {
      context.clearRect(0, 0, width, height);
      draw(context, width, height, time / 1000, palette);
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      paint(time);
      frame = onScreen && !reducedMotion.matches ? requestAnimationFrame(loop) : 0;
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (reducedMotion.matches || !onScreen) paint(0);
      else frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      restart();
    };

    const onTheme = () => {
      readColors();
      restart();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    const visibilityObserver = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      restart();
    });
    visibilityObserver.observe(canvas);
    reducedMotion.addEventListener("change", restart);

    readColors();
    resize();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      reducedMotion.removeEventListener("change", restart);
    };
  }, [draw]);

  return <canvas aria-hidden="true" className={className} data-testid={testId} ref={canvasRef} />;
}

type SheetOptions = {
  rows: number;
  tipX: number;
  tipY: number;
  ridgeLeft: number;
  curve: number;
  spread: number;
  main: string;
  accent?: string;
};

/**
 * A perspective sheet of dots: a thin tip at the top right that sweeps down
 * and fans out towards the lower left, with the dots drifting right to left.
 */
function drawSheet(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
  options: SheetOptions,
) {
  const { rows, tipX, tipY, ridgeLeft, curve, spread, main, accent } = options;
  const density = width < 640 ? 0.8 : 1;
  const fadeBand = Math.min(140, height * 0.25);
  for (const layer of accent ? (["main", "accent"] as const) : (["main"] as const)) {
    const isAccent = layer === "accent";
    context.fillStyle = isAccent && accent ? accent : main;

    for (let row = 0; row < rows; row += 1) {
      const t = row / (rows - 1);
      if (isAccent && (row % 3 !== 1 || t < 0.06)) continue;

      const depth = Math.pow(t, 2.1);
      const spacing = (isAccent ? 12 + 22 * t : 3.4 + 3.2 * t) * density;
      const fadeOut = 1 - clamp((t - 0.62) / 0.38) * 0.85;
      const alpha = isAccent
        ? Math.min(1, (t - 0.06) * 7) * (1 - 0.35 * t) * fadeOut
        : (1 - 0.72 * t) * fadeOut;
      const size = isAccent ? 1.4 + 0.9 * t : 1 + 0.4 * t;
      // A different start for every row keeps neighbouring rows from lining up
      // into swirls, so each row reads as its own fine dotted line.
      const jitter = Math.abs(Math.sin(row * 12.9898) * 43758.5453) % 1;
      const travel = (seconds * (6 + 22 * t) + jitter * spacing) % spacing;
      let applied = -1;

      for (let x = tipX + spacing - travel; x > -spacing; x -= spacing) {
        if (x > tipX) continue;
        const u = clamp(1 - x / tipX);
        const ridge = tipY + (ridgeLeft - tipY) * Math.pow(u, curve);
        const thickness = height * (0.03 + 0.97 * Math.pow(u, spread));
        const swell = Math.sin(x * 0.005 + seconds * 0.55 + t * 4) * 7 * t * u;
        const y = ridge + thickness * depth + swell;
        if (y > height) continue;
        const dotAlpha = alpha * clamp((height - y) / fadeBand);
        if (dotAlpha !== applied) {
          context.globalAlpha = dotAlpha;
          applied = dotAlpha;
        }
        context.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
  }
}

const drawHero: Draw = (context, width, height, seconds, palette) => {
  const desktop = width >= 1024;
  drawSheet(context, width, height, seconds, {
    rows: 84,
    tipX: desktop ? Math.min(width, (width + 1232) / 2 - 24) : width,
    tipY: desktop ? 8 : 6,
    ridgeLeft: desktop ? 190 : height * 0.24,
    curve: 1.6,
    spread: desktop ? 0.8 : 0.9,
    main: palette.blue,
    accent: palette.red,
  });
};

const drawFooter: Draw = (context, width, height, seconds, palette) => {
  drawSheet(context, width, height, seconds * 1.4, {
    rows: 44,
    tipX: width,
    tipY: 10,
    ridgeLeft: height * 0.5,
    curve: 1.7,
    spread: 1.3,
    main: palette.neutral,
  });
};

const drawRibbon: Draw = (context, width, height, seconds, palette) => {
  const rows = 54;
  const columns = Math.max(64, Math.round(width / 3.8));

  for (let row = 0; row < rows; row += 1) {
    const v = (row / (rows - 1)) * 2 - 1;
    const isRed = row % 8 === 4;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const drift = (seconds * 0.5 + (row % 2) * 0.5) % 1;

    for (let column = -1; column < columns; column += 1) {
      const u = (column + drift) / columns;
      if (u < 0 || u > 1) continue;
      const twist = u * 4.6 + 0.5 + seconds * 0.28;
      const center = height * 0.52 + Math.sin(u * 5.4 - seconds * 0.5) * height * 0.17;
      const y = center + v * height * 0.3 * Math.sin(twist);
      const facing = (Math.cos(twist) * v + 1) / 2;
      const size = 1.1 + 0.9 * facing;
      context.globalAlpha =
        Math.min(1, u / 0.2) * Math.min(1, (1 - u) / 0.04) * (0.28 + 0.72 * facing);
      context.fillRect(u * width - size / 2, y - size / 2, size, size);
    }
  }
};

const drawColossus: Draw = (context, width, height, seconds, palette) => {
  const rows = 30;
  const apexX = width * 0.04;
  const apexY = height * 1.02;
  const horizon = height * 0.54;
  const spacing = 7;
  const travel = (seconds * 9) % spacing;

  for (let row = 0; row < rows; row += 1) {
    const t = row / (rows - 1);
    const edgeY = horizon + (height * 1.5 - horizon) * Math.pow(t, 1.7);
    const stagger = row % 2 === 0 ? 0 : spacing / 2;
    const lift = Math.sin(seconds * 0.7 + t * 5) * 2 * (1 - t);

    for (let x = apexX + ((travel + stagger) % spacing); x < width + spacing; x += spacing) {
      const q = (x - apexX) / (width - apexX);
      const y = apexY + (edgeY - apexY) * q + lift * q;
      if (y > height) continue;
      const isRed = row < 2 && q > 0.82;
      context.fillStyle = isRed ? palette.red : palette.blue;
      context.globalAlpha = clamp(q * 1.3) * (isRed ? 1 : 1 - 0.4 * t);
      const size = 1.2 + 0.7 * t;
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/**
 * Tilted concentric rings of dots that keep growing outwards from a dark
 * centre, each ring turning slowly in the opposite direction to its neighbour.
 */
const drawRings: Draw = (context, width, height, seconds, palette) => {
  const centerX = width * 0.74;
  const centerY = height * 0.66;
  const count = 34;
  const fadeEdge = width * 0.42;
  const progress = seconds * 0.22;
  const phase = progress % 1;
  const shift = Math.floor(progress);
  const tilt = -0.16;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  for (let index = 0; index < count; index += 1) {
    const ring = index + phase;
    const radiusX = 16 + ring * 8 * (1 + ring * 0.035);
    const radiusY = radiusX * 0.46;
    const id = index - shift;
    const isRed = ((id % 9) + 9) % 9 === 2;
    const fade = Math.min(1, ring / 1.2) * clamp((count - ring) / 12);
    context.fillStyle = isRed ? palette.red : palette.blue;
    const ringAlpha = fade * (isRed ? 1 : 0.8);
    const dots = Math.max(18, Math.round((Math.PI * (radiusX + radiusY)) / 4.6));
    const turn = seconds * 0.12 * (id % 2 === 0 ? 1 : -1) + id * 0.7;
    const size = 1.15 + Math.min(0.5, ring * 0.02);

    for (let dot = 0; dot < dots; dot += 1) {
      const angle = (dot / dots) * Math.PI * 2 + turn;
      const localX = Math.cos(angle) * radiusX;
      const localY = Math.sin(angle) * radiusY;
      const x = centerX + localX * cos - localY * sin;
      const y = centerY + localX * sin + localY * cos;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      context.globalAlpha = ringAlpha * clamp(x / fadeEdge);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/**
 * A dotted floor seen in perspective: rays fan out from a point on the
 * horizon while the cross rows keep travelling towards the viewer.
 */
const drawGrid: Draw = (context, width, height, seconds, palette) => {
  const apexX = width * 0.46;
  const horizon = height * 0.36;
  const floor = height - horizon;
  const fadeEdge = width * 0.38;
  const rows = 8;
  const progress = seconds * 0.3;
  const phase = progress % 1;
  const shift = Math.floor(progress);

  for (let index = 0; index < rows; index += 1) {
    const depth = (index + phase) / rows;
    const y = horizon + 3 + floor * Math.pow(depth, 1.8) * 1.15;
    if (y > height) continue;
    const id = index - shift;
    const isRed = ((id % 4) + 4) % 4 === 1;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const rowAlpha = Math.min(1, depth * 6 + 0.3) * (isRed ? 1 : 0.75);
    const spacing = 4.2;
    const size = 1.1 + 0.5 * depth;
    const drift = (seconds * 5 * (id % 2 === 0 ? 1 : -1)) % spacing;
    for (let x = ((apexX + drift) % spacing) - spacing; x < width; x += spacing) {
      context.globalAlpha = rowAlpha * clamp(x / fadeEdge);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }

  context.fillStyle = palette.blue;
  const rays = 23;
  const reach = Math.hypot(width, floor) * 1.1;
  const spacing = 5.5;
  const travel = (seconds * 9) % spacing;
  for (let ray = 0; ray < rays; ray += 1) {
    const spread = (ray / (rays - 1)) * 2 - 1;
    const angle = Math.PI / 2 - spread * 1.48;
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    for (let distance = travel; distance < reach; distance += spacing) {
      const x = apexX + directionX * distance;
      const y = horizon + directionY * distance;
      if (x < 0 || x > width || y > height) break;
      const near = clamp((y - horizon) / floor);
      context.globalAlpha = (0.5 + 0.5 * near) * clamp(x / fadeEdge);
      const size = 1.1 + 0.6 * near;
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

const smooth = (value: number) => {
  const c = clamp(value);
  return c * c * (3 - 2 * c);
};

/**
 * Enterprise hero: wide bands of dotted lines on the left that gather into
 * one tight stream on the right, drifting right to left.
 */
const drawStream: Draw = (context, width, height, seconds, palette) => {
  const compact = width < 640;
  const rows = compact ? 56 : 84;
  const bands = 7;
  const spacing = compact ? 5 : 4.2;
  const size = 1.15;

  for (let row = 0; row < rows; row += 1) {
    const v = row / (rows - 1);
    const band = Math.floor(v * bands);
    if (v * bands - band > 0.84) continue;
    const isRed = row % 11 === 5;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const jitter = Math.abs(Math.sin(row * 12.9898) * 43758.5453) % 1;
    const travel = (seconds * (7 + 9 * v) + jitter * spacing) % spacing;
    const leftY = height * (0.04 + 0.98 * v);
    const rightY = height * (0.06 + 0.3 * v);
    let applied = -1;

    for (let x = width + spacing - travel; x > -spacing; x -= spacing) {
      const u = x / width;
      const gather = smooth((u - 0.12) / 0.68);
      const wave = Math.sin(u * 5 + band * 0.9 + seconds * 0.4) * height * 0.02 * (1 - gather);
      const y = leftY + (rightY - leftY) * gather + wave;
      const alpha =
        clamp(u / 0.06) *
        clamp((1 - u) / 0.05) *
        (1 - 0.78 * v * (1 - gather)) *
        (isRed ? 1 : 0.85);
      if (alpha !== applied) {
        context.globalAlpha = alpha;
        applied = alpha;
      }
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/**
 * Government hero: a rolling field of short dashes, blue on the left
 * blending into red on the right.
 */
const drawField: Draw = (context, width, height, seconds, palette) => {
  const compact = width < 640;
  const rows = compact ? 46 : 66;
  const spacing = compact ? 9 : 7.5;

  for (const layer of ["blue", "red"] as const) {
    const isRed = layer === "red";
    context.fillStyle = isRed ? palette.red : palette.blue;

    for (let row = 0; row < rows; row += 1) {
      const v = row / (rows - 1);
      const baseY = height * (0.02 + 0.96 * v);
      const jitter = Math.abs(Math.sin(row * 12.9898) * 43758.5453) % 1;
      const travel = (seconds * (5 + 8 * v) + jitter * spacing) % spacing;
      const edge = 0.24 + 0.08 * Math.sin(v * 9);
      const rowFade = clamp(v / 0.06) * clamp((1 - v) / 0.12);

      for (let x = width + spacing - travel; x > -spacing; x -= spacing) {
        const u = x / width;
        const mix = smooth((u - edge) / 0.3);
        const ridge = Math.sin(u * 5.2 - v * 7 + seconds * 0.25);
        const crest = 0.3 + 0.7 * Math.pow(ridge * 0.5 + 0.5, 2);
        const alpha = (isRed ? mix * 0.85 : 1 - mix) * crest * rowFade;
        if (alpha < 0.04) continue;
        const y = baseY + ridge * height * 0.035 + Math.sin(u * 11 + v * 3) * height * 0.008;
        context.globalAlpha = alpha;
        context.fillRect(x - 1.75, y - 0.6, 3.5, 1.2);
      }
    }
  }
};

/**
 * Concentric dotted rings centred above the top right corner: blue near the
 * centre, red further out, each ring turning against its neighbour.
 */
const drawOrbit: Draw = (context, width, height, seconds, palette) => {
  const centerX = width * 0.78;
  const centerY = -height * 0.1;
  const reach = Math.hypot(centerX, height - centerY);
  const gap = 15;
  const count = Math.ceil(reach / gap);
  const fadeEdge = width * 0.55;

  for (let ring = 2; ring < count; ring += 1) {
    const radius = ring * gap;
    const isRed = radius > reach * 0.4;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const step = isRed ? 5 : 8;
    const dots = Math.max(12, Math.round((Math.PI * 2 * radius) / step));
    const turn = (seconds * 6 * (ring % 2 === 0 ? 1 : -1)) / radius + ring * 0.37;
    const size = isRed ? 1.2 : 1.5;

    for (let dot = 0; dot < dots; dot += 1) {
      const angle = (dot / dots) * Math.PI * 2 + turn;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      context.globalAlpha = clamp(x / fadeEdge) * (isRed ? 0.9 : 1);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/**
 * Wavy dotted lines that start wide on the left and meet in a single point
 * on the right.
 */
const drawFunnel: Draw = (context, width, height, seconds, palette) => {
  const lines = 26;
  const spacing = 4.6;
  const travel = (seconds * 10) % spacing;

  for (let line = 0; line < lines; line += 1) {
    const offset = (line / (lines - 1)) * 2 - 1;
    const isRed = line % 6 === 3;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const size = isRed ? 1.4 : 1.6;

    for (let x = width - travel; x > 0; x -= spacing) {
      const u = x / width;
      const open = Math.pow(1 - u, 1.35);
      const wave = Math.sin(u * 9 - seconds * 0.9 + line * 0.35) * height * 0.1 * open;
      const y = height / 2 + offset * height * 0.6 * open + wave;
      if (y < 0 || y > height) continue;
      context.globalAlpha = clamp(u / 0.4) * (0.55 + 0.45 * u);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/** Nested dotted squares that keep growing and turning, like a tunnel. */
const drawTunnel: Draw = (context, width, height, seconds, palette) => {
  const centerX = width * 0.66;
  const centerY = height * 0.4;
  const count = 19;
  const progress = seconds * 0.25;
  const phase = progress % 1;
  const shift = Math.floor(progress);
  const fadeEdge = width * 0.5;

  for (let index = 0; index < count; index += 1) {
    const level = index + phase;
    const half = 13 * Math.pow(1.19, level);
    const id = index - shift;
    const isRed = ((id % 6) + 6) % 6 === 2;
    context.fillStyle = isRed ? palette.red : palette.blue;
    const rotation = 0.5 + level * 0.1;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const dots = Math.max(8, Math.round((half * 8) / 4.5));
    const levelAlpha = Math.min(1, level / 1.5) * clamp((count - level) / 5);
    const size = 1.3;

    for (let dot = 0; dot < dots; dot += 1) {
      const position = (dot / dots) * 4;
      const side = Math.floor(position);
      const along = (position - side) * 2 - 1;
      const localX = side === 0 ? along : side === 1 ? 1 : side === 2 ? -along : -1;
      const localY = side === 0 ? -1 : side === 1 ? along : side === 2 ? 1 : -along;
      const x = centerX + (localX * cos - localY * sin) * half;
      const y = centerY + (localX * sin + localY * cos) * half;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      context.globalAlpha = levelAlpha * clamp(x / fadeEdge);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

/** A twisting dotted ribbon that crosses over itself in one large loop. */
const drawLoop: Draw = (context, width, height, seconds, palette) => {
  const rows = 26;
  const steps = Math.max(120, Math.round(width / 2.4));
  const a = height * 0.26;
  const b = height * 0.4;
  const centerX = width * 0.6;
  const centerY = height * 0.5;
  const halfWidth = height * 0.15;
  const fadeEdge = width * 0.5;
  const drift = (seconds * 0.6) % 1;

  for (let row = 0; row < rows; row += 1) {
    const v = (row / (rows - 1)) * 2 - 1;
    const isRed = row % 7 === 3;
    context.fillStyle = isRed ? palette.red : palette.blue;

    for (let step = 0; step < steps; step += 1) {
      const u = (step + drift) / steps;
      const theta = (u * 2 - 1) * (Math.PI - 0.15);
      const tangentX = a - b * Math.cos(theta);
      const tangentY = b * Math.sin(theta);
      const length = Math.hypot(tangentX, tangentY) || 1;
      const twist = theta * 0.9 + seconds * 0.35;
      const across = v * halfWidth * Math.cos(twist);
      const x = centerX + a * theta - b * Math.sin(theta) - (tangentY / length) * across;
      const y = centerY - b * Math.cos(theta) + (tangentX / length) * across;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const facing = (Math.sin(twist) * v + 1) / 2;
      const size = 1 + 0.7 * facing;
      context.globalAlpha =
        clamp(x / fadeEdge) * clamp(u / 0.08) * clamp((1 - u) / 0.08) * (0.3 + 0.7 * facing);
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
};

export function HeroWave() {
  return (
    <DotCanvas
      className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-screen -translate-x-1/2 lg:h-[620px]"
      draw={drawHero}
      testId="hero-wave"
    />
  );
}

export function RibbonArtwork() {
  return (
    <DotCanvas
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-40 md:w-[68%] md:opacity-100"
      draw={drawRibbon}
      testId="ribbon-artwork"
    />
  );
}

export function ColossusArtwork() {
  return (
    <DotCanvas
      className="pointer-events-none absolute bottom-0 right-0 h-20 w-full md:h-28 lg:h-full lg:w-[66%]"
      draw={drawColossus}
      testId="colossus-artwork"
    />
  );
}

export function PartnerArtwork() {
  return (
    <DotCanvas
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-50 sm:w-[70%] sm:opacity-100"
      draw={drawRings}
      testId="partner-artwork"
    />
  );
}

export function BiosecurityArtwork({
  className = "pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-50 sm:w-[72%] sm:opacity-100",
}: {
  className?: string;
}) {
  return <DotCanvas className={className} draw={drawGrid} testId="biosecurity-artwork" />;
}

export function FooterWave() {
  return (
    <div className="relative h-52 overflow-hidden sm:h-64" aria-hidden="true">
      <DotCanvas className="absolute inset-0 size-full" draw={drawFooter} testId="footer-wave" />
    </div>
  );
}

const artworkFill = "pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-45";

export function StreamWave() {
  return (
    <DotCanvas
      className="pointer-events-none absolute left-1/2 top-5 h-[300px] w-screen -translate-x-1/2 sm:h-[340px]"
      draw={drawStream}
      testId="stream-wave"
    />
  );
}

export function FieldWave() {
  return (
    <DotCanvas
      className="pointer-events-none absolute left-1/2 -top-4 h-[560px] w-screen -translate-x-1/2 sm:h-[540px]"
      draw={drawField}
      testId="field-wave"
    />
  );
}

export function OrbitArtwork() {
  return (
    <DotCanvas
      className={`${artworkFill} sm:w-[55%] sm:opacity-100`}
      draw={drawOrbit}
      testId="orbit-artwork"
    />
  );
}

export function FunnelArtwork() {
  return (
    <DotCanvas
      className={`${artworkFill} sm:w-[52%] sm:opacity-100`}
      draw={drawFunnel}
      testId="funnel-artwork"
    />
  );
}

export function TunnelArtwork() {
  return (
    <DotCanvas
      className={`${artworkFill} sm:w-[62%] sm:opacity-100`}
      draw={drawTunnel}
      testId="tunnel-artwork"
    />
  );
}

export function LoopArtwork() {
  return (
    <DotCanvas
      className={`${artworkFill} sm:w-[68%] sm:opacity-100`}
      draw={drawLoop}
      testId="loop-artwork"
    />
  );
}
