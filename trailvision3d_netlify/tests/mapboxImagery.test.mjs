import test from 'node:test';
import assert from 'node:assert/strict';
import { mapboxImageryConfig } from '../src/mapboxImagery.mjs';

test('missing or secret Mapbox credentials never produce tile requests', () => {
  for (const token of [undefined, '', '  ', 'sk.test', 'invalid']) {
    assert.equal(mapboxImageryConfig(token), null);
  }
});
test('satellite image dimensions match retina and compact request URLs', () => {
  const desktop = mapboxImageryConfig(' pk.test ');
  const mobile = mapboxImageryConfig('pk.test', true);
  assert.match(desktop.url, /mapbox\.satellite\/\{z\}\/\{x\}\/\{y\}@2x\.jpg90\?access_token=pk.test$/);
  assert.equal(desktop.tileWidth, 512); assert.equal(desktop.tileHeight, 512);
  assert.doesNotMatch(mobile.url, /@2x/);
  assert.equal(mobile.tileWidth, 256); assert.equal(mobile.tileHeight, 256);
  assert.equal(mobile.hasAlphaChannel, false);
  assert.equal(mobile.enablePickFeatures, false);
  assert.equal(mobile.minimumLevel, 0); assert.equal(mobile.maximumLevel, 19);
});
