import { expect, test } from 'bun:test';
import { toBraille } from './braille';

test('全点灯は ⣿、全消灯は ⠀', () => {
  expect(toBraille(() => true, 2, 4)).toEqual(['⣿']);
  expect(toBraille(() => false, 2, 4)).toEqual(['⠀']);
});

test('左上だけ ⠁、右下だけ ⢀', () => {
  expect(toBraille((x, y) => x === 0 && y === 0, 2, 4)).toEqual(['⠁']);
  expect(toBraille((x, y) => x === 1 && y === 3, 2, 4)).toEqual(['⢀']);
});
