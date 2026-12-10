import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { selectedLocationOption } from '../src/lib/locationSelection';

test('selects the confirmed active mode, without guessing background or on from stale data', () => {
  assert.equal(selectedLocationOption(false, 'idle'), 'off');
  assert.equal(selectedLocationOption(true, 'foreground'), 'foreground');
  assert.equal(selectedLocationOption(true, 'background'), 'background');
  assert.equal(selectedLocationOption(true, 'idle'), undefined);
  assert.equal(selectedLocationOption(false, 'foreground'), undefined);
  assert.equal(selectedLocationOption(true, undefined), undefined);
  assert.equal(selectedLocationOption(false, undefined), undefined);
});
