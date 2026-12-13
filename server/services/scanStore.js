import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dataFile = fileURLToPath(new URL('../data/scans.json', import.meta.url));

export const localStore = {
  async list() {
    const scans = await readScans();
    return scans.map(({ findings: _findings, ...summary }) => summary);
  },
  async all() {
    return readScans();
  },
  async get(id) {
    return (await readScans()).find(scan => scan.id === id) || null;
  },
  async save(scan) {
    const scans = await readScans();
    scans.unshift(scan);
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(scans, null, 2), 'utf8');
  }
};

async function readScans() {
  try {
    return JSON.parse(await fs.readFile(dataFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw new Error('Unable to read local scan history.');
  }
}
