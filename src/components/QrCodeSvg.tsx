import { useMemo } from 'react';

/**
 * Deterministic offline SVG QR illustration encoding transfer payload visually
 * without relying on external QR image APIs.
 */
export function QrCodeSvg({
  value,
  size = 176,
}: {
  value: string;
  size?: number;
}) {
  const cells = useMemo(() => {
    const gridSize = 21;
    const matrix: boolean[][] = Array.from({ length: gridSize }, () =>
      Array(gridSize).fill(false),
    );

    const drawFinder = (startR: number, startC: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[startR + r][startC + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, gridSize - 7);
    drawFinder(gridSize - 7, 0);

    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= gridSize - 8;
        const inBottomLeft = r >= gridSize - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        matrix[r][c] = (seed & 1) === 1;
      }
    }

    return matrix;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 23 23"
      role="img"
      aria-label={`Mã QR chuyển khoản ${value}`}
      className="rounded-xl border border-[#F0CFA0] bg-[#FFFDF8] p-2 shadow-xs"
    >
      <rect width="23" height="23" fill="#FFFDF8" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c + 1}
              y={r + 1}
              width="1"
              height="1"
              fill="#2D1E24"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
