import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../data/',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const parse=p=>JSON.parse(read(p).toString());
test('28 exact original JSON files match recorded SHA-256 and git blob',()=>{
 const records=parse('research/manifest.json');assert.equal(records.length,28);
 for(const r of records){
  const buffer=read('research/'+r.path);
  assert.equal(createHash('sha256').update(buffer).digest('hex'),r.sha256,r.path);
  assert.equal(createHash('sha1').update('blob '+buffer.length+'\0').update(buffer).digest('hex'),r.git_blob_sha,r.path);
 }
 for(const file of ['assessment_tools','constructs','curriculum','matching_matrix','prototypes'])assert.deepEqual(read('reference/'+file+'.json'),read('research/references/'+file+'.json'));
});
