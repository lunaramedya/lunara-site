// Kullanım: npm run admin:hash
// Şifreyi ekranda göstermeden sorar ve Vercel'e ADMIN_PASSWORD_HASH olarak eklenecek değeri üretir.
import crypto from 'node:crypto';

function readHidden(prompt) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(prompt);
    let value = '';
    if (!stdin.isTTY) {
      stdin.setEncoding('utf8');
      stdin.once('data', (d) => resolve(String(d).split(/\r?\n/)[0]));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (char) => {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        process.exit(1);
      } else if (char === '\u007f') {
        value = value.slice(0, -1);
      } else {
        value += char;
      }
    };
    stdin.on('data', onData);
  });
}

const password = await readHidden('Yeni yönetici şifresi (en az 12 karakter): ');
if (!password || password.length < 12) {
  console.error('Şifre en az 12 karakter olmalı.');
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64);
console.log('\nVercel > lunara-site > Settings > Environment Variables bölümüne ekleyin:\n');
console.log(`ADMIN_PASSWORD_HASH=scrypt$${salt.toString('hex')}$${hash.toString('hex')}`);
console.log('\nEkledikten sonra eski ADMIN_PASSWORD değişkenini silebilirsiniz.');
