#!/usr/bin/env node
/** Fails when the gzip size of all JS in <dist>/assets exceeds <maxKB> (success criterion SC8). */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [, , dist = 'dist', maxKB = '85'] = process.argv;
const dir = path.join(dist, 'assets');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
const total = files.reduce((n, f) => n + zlib.gzipSync(fs.readFileSync(path.join(dir, f)), { level: 9 }).length, 0) / 1000;
const ok = total <= Number(maxKB);
console.log(`JS bundle: ${total.toFixed(2)} kB gzip (budget ${maxKB} kB) -> ${ok ? 'OK' : 'OVER BUDGET'}`);
process.exit(ok ? 0 : 1);
