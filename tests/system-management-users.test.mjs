// The two account views must read the same browser-local records without writing them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../shared/system-management-users.js', import.meta.url), 'utf8');
let checks = 0;
const eq = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
function setup(stored, denied = false) {
  let writes = 0;
  const window = { localStorage: {
    getItem(key) { assert.equal(key, 'platform-user-management-v1'); if (denied) throw Error('denied'); return stored; },
    setItem() { writes++; }
  } };
  vm.runInNewContext(source, { window });
  return { model: window.SystemManagementUsers, writes: () => writes };
}
const initial = setup(null), seed = JSON.parse(JSON.stringify(initial.model.initial()));
eq(initial.model.storageKey, 'platform-user-management-v1');
eq(seed.length, 12);
eq(seed[0].account, 'admin');
eq(seed.at(-1).account, 'kjchsecadmin');
eq(initial.model.list().length, 12);
const copy = initial.model.initial(); copy[0].name = 'changed';
eq(initial.model.initial()[0].name, '测试总管');
const sample = [{ ...seed[0], name: '已修改用户', status: '停用' }];
const saved = setup(JSON.stringify(sample));
eq(saved.model.list()[0].name, '已修改用户');
eq(saved.model.list()[0].status, '停用');
const read = saved.model.list(); read[0].name = 'external mutation';
eq(saved.model.list()[0].name, '已修改用户');
eq(setup('[]').model.list().length, 0);
eq(setup('{broken').model.list().length, 12);
eq(setup(JSON.stringify([seed[0], seed[0]])).model.list().length, 12);
eq(setup(JSON.stringify([{ ...seed[0], name: null }])).model.list().length, 12);
eq(setup(JSON.stringify([{ ...seed[0], status: 'arbitrary' }])).model.list().length, 12);
eq(setup(JSON.stringify(sample), true).model.list().length, 12);
eq(initial.writes() + saved.writes(), 0);
console.log(JSON.stringify({ checks, scope: 'Shared user storage compatibility, independent copies, corrupt/denied/empty storage and no writes' }));
