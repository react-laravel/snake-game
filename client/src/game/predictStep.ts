import type { Dir, GridSize, SnakeSegment } from '../types/game';

const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Cells your snake must not enter this tick. A head-on meeting point is empty, so it is added beside bodies. */
export function stepBlocks(blocked: ReadonlySet<string>, threat: { kind?: string; x: number; y: number } | null | undefined): ReadonlySet<string> {
  if (threat?.kind !== 'head-on') return blocked;
  const next = new Set(blocked);
  next.add(`${threat.x},${threat.y}`);
  return next;
}

/** The direction the next tick will use. Your own queued turn counts; others stay on the server heading. */
export function headingDir(dir: Dir | undefined, pending: Dir | undefined, self: boolean): Dir | undefined {
  if (self && pending) return pending;
  return dir;
}

/** One step ahead. A wall or a blocked cell stops the prediction. Food on the next cell keeps the tail. */
export function predictSnake(snake: SnakeSegment[], dir: Dir | undefined, grid: { w: number; h: number }, foods: SnakeSegment[] = [], blocked?: ReadonlySet<string>): SnakeSegment[] {
  if (!dir || snake.length === 0) return snake;
  const [dx, dy] = STEP[dir];
  const head = { x: snake[0].x + dx, y: snake[0].y + dy };
  if (head.x < 0 || head.y < 0 || head.x >= grid.w || head.y >= grid.h) return snake;
  if (blocked?.has(`${head.x},${head.y}`)) return snake;
  if (foods.some((food) => food.x === head.x && food.y === head.y)) return [head, ...snake];
  if (snake.length === 1) return [head];
  return [head, ...snake.slice(0, -1)];
}

/** Slide from the latest server body toward the next cell. Blend 0 stays on the server; blend 1 is the prediction. */
export function leadSnake(snake: SnakeSegment[], dir: Dir | undefined, blend: number, grid: GridSize, frozen = false, foods: SnakeSegment[] = [], blocked?: ReadonlySet<string>): SnakeSegment[] {
  if (frozen || blend <= 0) return snake;
  const next = predictSnake(snake, dir, grid, foods, blocked);
  if (next === snake) return snake;
  if (blend >= 1) return next;
  if (next.length === snake.length + 1) {
    const from = snake[0];
    const head = next[0];
    return [{ x: from.x + (head.x - from.x) * blend, y: from.y + (head.y - from.y) * blend }, ...snake];
  }
  return next.map((segment, index) => {
    const from = snake[index];
    return { x: from.x + (segment.x - from.x) * blend, y: from.y + (segment.y - from.y) * blend };
  });
}
