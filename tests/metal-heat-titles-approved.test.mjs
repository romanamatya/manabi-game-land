import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const approved = [
  [3, '金ぞくルーキー', 'b123ad28d93df6450e822bc84d279c91c63586467148ea870a6e9f19a684f69d'],
  [5, 'ねつのハンター', 'e158892689cbda7ac250a2dcba1091bd4bb70067e6c135c9b1e7ded3e996a46b'],
  [10, '金ぞくマスター', '04ea686c40b3a5b35d2ec7d85df4324072ae4a1bb07a6847b37f51acbcf7fa51'],
  [15, '伝熱の達人', '22028c0cc6255def4cd52ef4dbf82c3a92aeadd5fb2bbde16d87ebc38f5e4b60'],
  [25, '金ぞくの覇王', '7b46311dd8f9ff10271a79f0fb80b961b01c273e3153389967de17a2bd15a292'],
];

function metalTitles(file) {
  const sandbox = { window: { ManabiProfileCatalog: [] } };
  vm.runInNewContext(readFileSync(file, 'utf8'), sandbox, { timeout: 2000 });
  const game = sandbox.window.ManabiProfileCatalog.find(game => game.id === 'metalHeat');
  assert.ok(game, 'metalHeat catalog entry must exist');
  return game.titles;
}

for (const directory of ['shared-src/site', 'preview', '.']) {
  test(`metal heat preserves record IDs and matches the five approved transparent PNGs in ${directory}`, () => {
    const titles = metalTitles(directory + '/profile-catalog.js');
    assert.equal(titles.length, approved.length);
    for (const [index, [threshold, name, sha256]] of approved.entries()) {
      const title = titles[index];
      const image = 'assets/metal-heat-titles/' + threshold + '.png';
      assert.equal(title.at, threshold);
      assert.equal(title.name, name);
      assert.equal(title.id, 'metalHeat:' + threshold);
      assert.equal(title.image, image);
      assert.equal(title.standalone, true);

      const png = readFileSync(directory + '/' + image);
      assert.equal(png.readBigUInt64BE(0), 0x89504e470d0a1a0an);
      assert.equal(png.toString('ascii', 12, 16), 'IHDR');
      assert.equal(png.readUInt32BE(16), 512);
      assert.equal(png.readUInt32BE(20), 512);
      assert.equal(png.readUInt8(25), 6, 'RGBA PNG required');
      assert.equal(createHash('sha256').update(png).digest('hex'), sha256, image);
    }
  });
}
