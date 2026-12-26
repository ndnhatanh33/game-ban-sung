// Dựng bản GitHub Pages có mật khẩu (cùng cách với asphalt-game): gói mã game vào site/game.bin, mã hóa bằng mật khẩu trong biến môi trường GAME_PASSWORD.
// Thử tại máy: npm install --no-save esbuild && GAME_PASSWORD='...' node tools/tank/trang.mjs
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
const pw = (process.env.GAME_PASSWORD ?? '').normalize('NFC').trim(); if (pw.length < 10) { console.error('::error::' + (pw ? 'Mật khẩu ngắn hơn 10 ký tự.' : 'Chưa có mật khẩu.') + ' Vào Settings > Secrets and variables > Actions, đặt secret tên GAME_PASSWORD dài ít nhất 10 ký tự.'); process.exit(1); }
const { build } = await import(process.env.ESBUILD || 'esbuild'), O = 'site/', enc = new TextEncoder(), S = crypto.subtle, SALT = enc.encode('dai-chien-tank');
const { outputFiles: [f] } = await build({ entryPoints: ['tank/js/main.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'none', target: 'es2022', plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: resolve('tank/vendor/three.module.min.js') })); b.onResolve({ filter: /^three\/addons\// }, a => ({ path: resolve('tank/vendor/jsm', a.path.slice(13)) })); } }] });
const js = f.text, html = readFileSync('tank/index.html', 'utf8').match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, ''); if (/<script/.test(html)) throw new Error('còn script trong thân trang');
const m = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: SALT, iterations: 600000 }, await S.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256), iv = crypto.getRandomValues(new Uint8Array(12));
const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', m, 'AES-GCM', false, ['encrypt']), enc.encode(JSON.stringify({ html, js }))));
rmSync(O, { recursive: true, force: true }); mkdirSync(O); cpSync('tank/assets', O + 'assets', { recursive: true }); cpSync('tank/style.css', O + 'style.css'); cpSync('tank/vendor/LICENSE', O + 'three-LICENSE.txt'); writeFileSync(O + '.nojekyll', ''); writeFileSync(O + 'game.bin', Buffer.concat([iv, ct]));
writeFileSync(O + 'index.html', readFileSync('tools/tank/cong.html', 'utf8').replace('__V__', Buffer.from(iv).toString('hex'))); console.log('Xong: site/, game.bin', (ct.length / 1024).toFixed(0), 'KB');
