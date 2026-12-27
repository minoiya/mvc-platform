import { randomBytes } from 'node:crypto';
import fs from 'node:fs';

const envPath = '.env';
const examplePath = '.env.example';

if (!fs.existsSync(envPath)) {
  fs.copyFileSync(examplePath, envPath);
}

let content = fs.readFileSync(envPath, 'utf8');

const ensureSecret = (key: string) => {
  const regex = new RegExp(`^${key}\\s*=\\s*$`, 'm');
  if (regex.test(content)) {
    const secret = randomBytes(48).toString('base64url');
    content = content.replace(regex, `${key} = ${secret}`);
  }
};

ensureSecret('JWT_ACCESS_SECRET');
ensureSecret('JWT_REFRESH_SECRET');

fs.writeFileSync(envPath, content, 'utf8');
console.log('.env updated with generated JWT secrets (empty keys only).');
