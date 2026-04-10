import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const coverageDirectory = path.resolve(__dirname, '..', 'coverage');

await rm(coverageDirectory, { recursive: true, force: true });
