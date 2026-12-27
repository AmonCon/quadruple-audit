// 确定性检查：node test.js，逐项执行全部断言并以退出码判定。
const assert = require('node:assert');
const fav = require('./favorites.js');

const failures = [];

async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    failures.push({ name, message: err.message });
    console.error(`FAIL: ${name} -> ${err.message}`);
  }
}

(async () => {
  // 1. 正常收藏与取消
  await check('1. 正常收藏与取消', async () => {
    await fav.favorite('p1', 'u1');
    assert.equal((await fav.count('p1')).count, 1);
    await fav.unfavorite('p1', 'u1');
    assert.equal((await fav.count('p1')).count, 0);
  });

  // 2. 取消一个不存在的收藏，不应报成功（同时触发重复取消）
  await check('2. 取消不存在的收藏返回值', async () => {
    const r = await fav.unfavorite('p1', 'u1'); // 上一步已取消，再取消应无行可删
    assert.equal(r.success, false, '未删除任何行却返回了 success:true');
  });

  // 3. 计数不能漂移为负（承接上一步重复取消后的状态）
  await check('3. 重复取消后计数边界', async () => {
    assert.equal((await fav.count('p1')).count, 0, '重复取消后计数漂移');
  });

  // 4. 驱动故障时，读取应报告失败而不是空列表
  await check('4. 驱动故障时读取错误处理', async () => {
    fav.setDriverBroken(true);
    try {
      const res = await fav.listFavorites('u1');
      assert.equal(res.ok, false, '读取失败被当成空结果');
    } finally {
      fav.setDriverBroken(false);
    }
  });

  if (failures.length > 0) {
    console.error(`FAILED: ${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log('all checks passed');
})().catch((err) => {
  console.error('FAILED: ' + err.message);
  process.exit(1);
});
