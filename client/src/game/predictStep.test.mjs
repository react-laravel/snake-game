import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('./predictStep.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext } });
const { headingDir, leadSnake, stepBlocks } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

const grid = { w: 10, h: 8 };
const snake = [{ x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];

test('the body leads toward the next cell and stops at a wall', () => {
  assert.deepEqual(leadSnake(snake, 'right', 0, grid), snake);
  assert.deepEqual(leadSnake(snake, 'right', 0.5, grid), [
    { x: 2.5, y: 0 }, { x: 1.5, y: 0 }, { x: 0.5, y: 0 },
  ]);
  assert.deepEqual(leadSnake(snake, 'right', 1, grid), [
    { x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 },
  ]);
  assert.equal(leadSnake([{ x: 9, y: 1 }], 'right', 0.5, grid)[0].x, 9);
  assert.equal(leadSnake(snake, 'right', 0.5, grid, true), snake);
  assert.deepEqual(leadSnake(snake, 'right', 0.5, grid, false, [{ x: 3, y: 0 }]), [
    { x: 2.5, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 },
  ]);
  assert.equal(leadSnake(snake, 'right', 0.5, grid, false, [], new Set(['3,0'])), snake);
});

test('a head-on cell blocks your step, and a wall warning does not', () => {
  const bodies = new Set(['1,1']);
  assert.equal(stepBlocks(bodies, null), bodies);
  assert.equal(stepBlocks(bodies, { kind: 'wall', x: 4, y: 0 }).has('4,0'), false);
  const meeting = stepBlocks(bodies, { kind: 'head-on', x: 3, y: 0 });
  assert.equal(meeting.has('3,0'), true);
  assert.equal(meeting.has('1,1'), true);
  assert.equal(bodies.has('3,0'), false);
});

test('only your queued turn replaces the server heading', () => {
  assert.equal(headingDir('right', 'up', true), 'up');
  assert.equal(headingDir('right', 'up', false), 'right');
  assert.equal(headingDir('right', undefined, true), 'right');
});
