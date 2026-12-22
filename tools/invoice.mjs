// 抓財政部統一發票中獎號碼（公開 RSS），存成 invoice.json：{at, ps:[{k:'2026-09', sp:特別獎, s:特獎, h:[頭獎…]}]}
// k = 該期第一個月（西元）；由 GitHub Actions 與股價一起每天執行
import { writeFileSync, readFileSync } from 'node:fs';

const r = await fetch('https://invoice.etax.nat.gov.tw/invoice.xml');
if (!r.ok) throw new Error('invoice.xml ' + r.status);
const xml = await r.text();
const ps = [];
for (const it of xml.split('<item>').slice(1)) {
  const t = it.match(/(\d{2,3})年\s*(\d{2})~(\d{2})月/), d = it.match(/<description>([\s\S]*?)<\/description>/);
  if (!t || !d) continue;
  const g = re => (d[1].match(re)?.[1] || '').match(/\d{8}/g) || [];
  const sp = g(/特別獎：([^<]*)/)[0], s = g(/特獎：([^<]*)/)[0], h = g(/頭獎：([^<]*)/);
  if (sp && s && h.length) ps.push({ k: `${+t[1] + 1911}-${t[2]}`, sp, s, h });
}
if (!ps.length) throw new Error('沒有解析到中獎號碼');
const out = JSON.stringify({ ps });
let old = ''; try { old = readFileSync('invoice.json', 'utf8'); } catch {}
if (out !== old) writeFileSync('invoice.json', out);
console.log('發票中獎號碼', ps.length, '期，最新', ps[0].k, out === old ? '（沒有變動）' : '（已更新）');
