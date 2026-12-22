// 抓證交所、櫃買中心當日收盤價，存成 prices.json：{d:'YYYY-MM-DD', p:{代號:[收盤價, 名稱]}}
// 由 GitHub Actions 每個交易日傍晚執行（.github/workflows/prices.yml）；只抓公開股價，不含任何個人資料
import { writeFileSync, readFileSync } from 'node:fs';

const keep = c => /^(\d{4}|00\d{3,4}[A-Z]?)$/.test(c); // 一般股票 4 碼、ETF 00 開頭
const rocToIso = s => { const m = String(s).match(/^(\d{2,3})(\d{2})(\d{2})$/); return m ? `${+m[1] + 1911}-${m[2]}-${m[3]}` : ''; };
const get = async u => { const r = await fetch(u, { headers: { accept: 'application/json' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };

const p = {}; let d = '';
const twse = await get('https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL');
for (const x of twse) { const v = parseFloat(x.ClosingPrice); if (keep(x.Code) && v > 0) { p[x.Code] = [v, x.Name]; d = d || rocToIso(x.Date); } }
const tpex = await get('https://www.tpex.org.tw/openapi/v1/tpex_mainboard_daily_close_quotes');
for (const x of tpex) { const c = x.SecuritiesCompanyCode, v = parseFloat(x.Close); if (keep(c) && v > 0) { p[c] = [v, x.CompanyName]; d = d || rocToIso(x.Date); } }

if (Object.keys(p).length < 500) throw new Error('股價筆數太少，不更新：' + Object.keys(p).length);
let old = ''; try { old = readFileSync('prices.json', 'utf8'); } catch {}
const out = JSON.stringify({ d, p });
if (out !== old) writeFileSync('prices.json', out);
console.log('日期', d, '共', Object.keys(p).length, '檔', out === old ? '（沒有變動）' : '（已更新）');
