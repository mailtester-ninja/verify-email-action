const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { verify, run } = require('./index');
const sample='test@example.com';
for (const [status, code, expected] of [
  [200,'ok','accepted'], [200,'mb','uncertain'], [200,'ko','rejected'],
  [200,'--','configuration_error'], [401,'ko','configuration_error'],
  [429,'ko','rate_limited'], [500,'ko','unavailable'], [200,'ok\nfoo=bar','unavailable']
]) {
  test(status+' '+expected, async () => {
    const result = await verify(sample,'free', async () => Response.json({code},{status}));
    assert.equal(result.status,expected);
    assert.equal(result.code, status===200 && ['ok','ko','mb'].includes(code) ? code : undefined);
  });
}
test('rejects multiple addresses before sending', async ()=>{
  let sent=false;
  const r=await verify('one@example.com,two@example.com','free',()=>{sent=true;});
  assert.equal(sent,false);
  assert.equal(r.status,'invalid_input');
});
test('network failures do not expose details',async()=>{
  assert.deepEqual(await verify(sample,'free',async()=>{throw Error(sample);}),{status:'unavailable'});
});
test('runner writes only fixed output values',async t=>{
  const dir=fs.mkdtempSync('.test-');
  t.after(()=>fs.rmSync(dir,{recursive:true}));
  const env={INPUT_EMAIL:'demo+qa@example.com',GITHUB_OUTPUT:dir+'/out'};
  for (const [response, exit, expected] of [
    [Response.json({code:'ko',message:'private'}),0,'status=rejected\ncode=ko\n'],
    [new Response('oops'),1,'status=unavailable\ncode=\n']
  ]) {
    fs.writeFileSync(env.GITHUB_OUTPUT,'');
    const actual=await run(env, async url=>{
      assert.equal(url.searchParams.get('email'),env.INPUT_EMAIL);
      assert.equal(url.searchParams.get('key'),'free');
      return response;
    });
    assert.equal(actual,exit);
    assert.equal(fs.readFileSync(env.GITHUB_OUTPUT,'utf8'),expected);
  }
});
