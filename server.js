'use strict';
const https = require('https');
const { Module } = require('module');
const SOURCES = ['https://aka.doubaocdn.com/s/SZpMpITiNH'];

function fetchText(url, depth) {
  depth = depth || 0;
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'user-agent': 'zhongyao-launcher' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && depth < 5) {
        res.resume();
        return fetchText(new URL(res.headers.location, url).toString(), depth + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('error', reject);
    req.setTimeout(30000, () => req.destroy(new Error('timeout')));
  });
}

(async function main() {
  let code = null;
  let lastErr = null;
  for (const u of SOURCES) {
    try {
      console.log('[launcher] 正在加载主程序…');
      code = await fetchText(u);
      if (code && code.length > 100000) break;
      code = null;
      lastErr = new Error('内容不完整');
    } catch (e) {
      lastErr = e;
      console.error('[launcher] 加载失败：', e.message);
    }
  }
  if (!code) {
    console.error('[launcher] 主程序加载失败，退出：', lastErr && lastErr.message);
    process.exit(1);
  }
  const m = new Module('/tmp/zhongyao_app.js', module);
  m.filename = '/tmp/zhongyao_app.js';
  m.paths = module.paths;
  m._compile(code, '/tmp/zhongyao_app.js');
})();
