import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('offline regional preparation preserves OSM topology, access and colour relations',()=>{
 const result=spawnSync('python3',['-m','unittest','discover','-s','tools','-p','test_region_osm.py'],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||result.error?.message);assert.match(result.stderr,/Ran 6 tests/);
});
