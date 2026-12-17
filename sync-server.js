const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const crypto = require('node:crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const TOKEN_FILE = path.join(DATA_DIR, 'server-token.txt');
const SYNC_FILE = path.join(DATA_DIR, 'shared-data.json');
const ACCOUNT_FILE = path.join(DATA_DIR, 'accounts.json');
const SESSION_FILE = path.join(DATA_DIR, 'sessions.json');
const PORT = Number(process.env.PORT) || 8080;
const MAX_BODY_BYTES = 100 * 1024 * 1024;
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function respondJson(response, status, value) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function isAuthorized(request, token) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.authorization || '');
  if (!match) return false;
  const supplied = Buffer.from(match[1], 'hex');
  const expected = Buffer.from(token, 'hex');
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

function isAllowedHost(hostHeader) {
  if (!hostHeader) return false;
  let hostname;
  try {
    hostname = new URL(`http://${hostHeader}`).hostname.replace(/^\[|\]$/g, '');
  } catch {
    return false;
  }
  if (hostname === 'localhost' || hostname === '::1') return true;
  if (net.isIP(hostname) !== 4) return false;
  const octets = hostname.split('.').map(Number);
  return octets[0] === 10
    || (octets[0] === 192 && octets[1] === 168)
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || octets[0] === 127;
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let length = 0;
    request.on('data', (chunk) => {
      length += chunk.length;
      if (length > MAX_BODY_BYTES) {
        reject(new Error('İstek 100 MB sınırını aşıyor.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

function getLocalAddresses() {
  const addresses = [];
  Object.values(os.networkInterfaces()).flat().forEach((network) => {
    if (!network || network.internal || network.family !== 'IPv4') return;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(network.address)) {
      addresses.push(network.address);
    }
  });
  return [...new Set(addresses)];
}

async function loadSharedData() {
  try {
    const saved = JSON.parse(await fs.promises.readFile(SYNC_FILE, 'utf8'));
    if (!Number.isSafeInteger(saved.revision) || saved.revision < 0
      || !saved.data || typeof saved.data !== 'object'
      || !saved.data.localStorage || typeof saved.data.localStorage !== 'object'
      || !Array.isArray(saved.data.notes)) {
      throw new Error('Paylaşılan veri dosyasının biçimi geçersiz.');
    }
    return saved;
  } catch (error) {
    if (error.code === 'ENOENT') return { revision: 0, data: { localStorage: {}, notes: [] } };
    throw error;
  }
}

async function saveSharedData(nextState) {
  const temporaryFile = `${SYNC_FILE}.${process.pid}.tmp`;
  await fs.promises.writeFile(temporaryFile, JSON.stringify(nextState), { mode: 0o600 });
  await fs.promises.rename(temporaryFile, SYNC_FILE);
}

async function loadJson(filePath, fallback) {
  try {
    return JSON.parse(await fs.promises.readFile(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

async function saveJson(filePath, value) {
  const temporaryFile = `${filePath}.${process.pid}.tmp`;
  await fs.promises.writeFile(temporaryFile, JSON.stringify(value), { mode: 0o600 });
  await fs.promises.rename(temporaryFile, filePath);
}

function normalizeUsername(username) {
  return typeof username === 'string' ? username.trim().toLowerCase() : '';
}

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 120000, 32, 'sha256').toString('hex');
}

function randomToken() {
  return crypto.randomBytes(32).toString('hex');
}

function getBearerToken(request) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.authorization || '');
  return match ? match[1] : '';
}

function deviceNameFromRequest(request, suppliedName) {
  if (typeof suppliedName === 'string' && suppliedName.trim()) return suppliedName.trim().slice(0, 80);
  const userAgent = request.headers['user-agent'] || '';
  return userAgent.slice(0, 80) || 'Bilinmeyen cihaz';
}

function serveStatic(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    respondJson(response, 405, { error: 'Method not allowed.' });
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    respondJson(response, 400, { error: 'Invalid path.' });
    return;
  }

  if (decodedPath.includes('\0') || decodedPath.split('/').some((part) => part.startsWith('.'))) {
    respondJson(response, 404, { error: 'Not found.' });
    return;
  }
  const relativePath = decodedPath === '/' ? 'home.html' : decodedPath.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, relativePath);
  if (!filePath.startsWith(`${ROOT}${path.sep}`) || filePath.startsWith(`${DATA_DIR}${path.sep}`)) {
    respondJson(response, 404, { error: 'Not found.' });
    return;
  }

  fs.promises.stat(filePath).then((stats) => {
    if (!stats.isFile()) {
      respondJson(response, 404, { error: 'Not found.' });
      return;
    }
    response.writeHead(200, {
      'Cache-Control': 'no-cache',
      'Content-Length': stats.size,
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(filePath).pipe(response);
  }).catch((error) => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      respondJson(response, 404, { error: 'Not found.' });
      return;
    }
    console.error('Dosya sunulamadı:', error);
    respondJson(response, 500, { error: 'Dosya sunulamadı.' });
  });
}

async function startServer() {
  await fs.promises.mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  let token;
  try {
    token = (await fs.promises.readFile(TOKEN_FILE, 'utf8')).trim();
    if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Sunucu erişim kodu dosyası geçersiz.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    token = crypto.randomBytes(32).toString('hex');
    await fs.promises.writeFile(TOKEN_FILE, `${token}\n`, { flag: 'wx', mode: 0o600 });
  }

  let sharedData = await loadSharedData();
  let accounts = await loadJson(ACCOUNT_FILE, {});
  let sessions = await loadJson(SESSION_FILE, {});
  const server = http.createServer(async (request, response) => {
    if (!isAllowedHost(request.headers.host)) {
      respondJson(response, 403, { error: 'Bu yerel ağ adresine izin verilmiyor.' });
      return;
    }
    let pathname;
    try {
      pathname = new URL(request.url, 'http://localhost').pathname;
    } catch {
      respondJson(response, 400, { error: 'Invalid request URL.' });
      return;
    }

    if (pathname === '/api/status' && request.method === 'GET') {
      respondJson(response, 200, { service: 'yorunge-local-sync', version: 1 });
      return;
    }

    if (pathname === '/api/auth/register' && request.method === 'POST') {
      try {
        const body = JSON.parse(await readRequestBody(request));
        const username = normalizeUsername(body.username);
        const password = typeof body.password === 'string' ? body.password : '';
        const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim().slice(0, 128) : '';
        if (!/^[a-z0-9._-]{3,32}$/i.test(username)) {
          respondJson(response, 400, { error: 'Kullanıcı adı 3-32 karakter ve sadece harf, rakam, nokta, tire veya alt tire içermeli.' });
          return;
        }
        if (password.length < 6 || password.length > 128) {
          respondJson(response, 400, { error: 'Şifre en az 6 karakter olmalı.' });
          return;
        }
        if (!deviceId) {
          respondJson(response, 400, { error: 'Cihaz kimliği bulunamadı.' });
          return;
        }
        if (accounts[username]) {
          respondJson(response, 409, { error: 'Bu kullanıcı adı zaten kullanılıyor.' });
          return;
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const passwordHash = hashPassword(password, salt);
        const approvedDevice = {
          id: deviceId,
          name: deviceNameFromRequest(request, body.deviceName),
          approvedAt: new Date().toISOString()
        };
        const sessionToken = randomToken();
        accounts[username] = {
          passwordSalt: salt,
          passwordHash,
          iterations: 120000,
          approvedDevices: [approvedDevice],
          pendingDevices: [],
          sync: { revision: 0, data: { localStorage: {}, notes: [] } }
        };
        sessions[sessionToken] = { username, deviceId, approved: true };
        await saveJson(ACCOUNT_FILE, accounts);
        await saveJson(SESSION_FILE, sessions);
        respondJson(response, 201, { token: sessionToken, username, deviceApproved: true });
      } catch (error) {
        if (error instanceof SyntaxError) respondJson(response, 400, { error: 'Geçersiz JSON.' });
        else {
          console.error('Hesap oluşturulamadı:', error);
          respondJson(response, 500, { error: 'Hesap oluşturulamadı.' });
        }
      }
      return;
    }

    if (pathname === '/api/auth/login' && request.method === 'POST') {
      try {
        const body = JSON.parse(await readRequestBody(request));
        const username = normalizeUsername(body.username);
        const password = typeof body.password === 'string' ? body.password : '';
        const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim().slice(0, 128) : '';
        const account = accounts[username];
        if (!account || !deviceId) {
          respondJson(response, 401, { error: 'Kullanıcı adı veya şifre hatalı.' });
          return;
        }
        const suppliedHash = hashPassword(password, account.passwordSalt);
        const supplied = Buffer.from(suppliedHash, 'hex');
        const expected = Buffer.from(account.passwordHash, 'hex');
        if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
          respondJson(response, 401, { error: 'Kullanıcı adı veya şifre hatalı.' });
          return;
        }
        const approved = account.approvedDevices.some((device) => device.id === deviceId);
        if (approved) {
          const sessionToken = randomToken();
          sessions[sessionToken] = { username, deviceId, approved: true };
          await saveJson(SESSION_FILE, sessions);
          respondJson(response, 200, { token: sessionToken, username, deviceApproved: true });
          return;
        }
        let pending = account.pendingDevices.find((device) => device.id === deviceId);
        if (!pending) {
          pending = {
            id: deviceId,
            name: deviceNameFromRequest(request, body.deviceName),
            requestedAt: new Date().toISOString()
          };
          account.pendingDevices.push(pending);
          await saveJson(ACCOUNT_FILE, accounts);
        }
        const pendingToken = randomToken();
        sessions[pendingToken] = { username, deviceId, approved: false };
        await saveJson(SESSION_FILE, sessions);
        respondJson(response, 202, { token: pendingToken, username, deviceApproved: false });
      } catch (error) {
        if (error instanceof SyntaxError) respondJson(response, 400, { error: 'Geçersiz JSON.' });
        else {
          console.error('Giriş yapılamadı:', error);
          respondJson(response, 500, { error: 'Giriş yapılamadı.' });
        }
      }
      return;
    }

    const bearerToken = getBearerToken(request);
    const session = sessions[bearerToken];

    if (pathname === '/api/auth/status' && request.method === 'GET') {
      if (!session) {
        respondJson(response, 401, { error: 'Oturum geçersiz.' });
        return;
      }
      const account = accounts[session.username];
      const approved = Boolean(account && account.approvedDevices.some((device) => device.id === session.deviceId));
      respondJson(response, 200, {
        username: session.username,
        deviceApproved: approved,
        pendingApproval: !approved
      });
      return;
    }

    if (pathname === '/api/auth/pending' && request.method === 'GET') {
      if (!session || !session.approved) {
        respondJson(response, 401, { error: 'Onaylı cihaz oturumu gerekli.' });
        return;
      }
      const account = accounts[session.username];
      respondJson(response, 200, { pendingDevices: account ? account.pendingDevices : [] });
      return;
    }

    if ((pathname === '/api/auth/approve' || pathname === '/api/auth/reject') && request.method === 'POST') {
      if (!session || !session.approved) {
        respondJson(response, 401, { error: 'Onaylı cihaz oturumu gerekli.' });
        return;
      }
      try {
        const body = JSON.parse(await readRequestBody(request));
        const deviceId = typeof body.deviceId === 'string' ? body.deviceId : '';
        const account = accounts[session.username];
        if (!account) {
          respondJson(response, 404, { error: 'Hesap bulunamadı.' });
          return;
        }
        const pendingIndex = account.pendingDevices.findIndex((device) => device.id === deviceId);
        if (pendingIndex < 0) {
          respondJson(response, 404, { error: 'Bekleyen cihaz bulunamadı.' });
          return;
        }
        const pending = account.pendingDevices[pendingIndex];
        account.pendingDevices.splice(pendingIndex, 1);
        if (pathname === '/api/auth/approve') {
          account.approvedDevices.push({
            id: pending.id,
            name: pending.name,
            approvedAt: new Date().toISOString()
          });
        }
        await saveJson(ACCOUNT_FILE, accounts);
        respondJson(response, 200, { ok: true });
      } catch (error) {
        if (error instanceof SyntaxError) respondJson(response, 400, { error: 'Geçersiz JSON.' });
        else respondJson(response, 500, { error: 'Cihaz işlemi tamamlanamadı.' });
      }
      return;
    }

    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      if (bearerToken) delete sessions[bearerToken];
      await saveJson(SESSION_FILE, sessions);
      respondJson(response, 200, { ok: true });
      return;
    }
    if (pathname === '/api/sync') {
      if (!session || !session.approved) {
        respondJson(response, 401, { error: 'Cihaz onayı bekleniyor veya oturum geçersiz.' });
        return;
      }
      const account = accounts[session.username];
      if (!account) {
        respondJson(response, 401, { error: 'Hesap bulunamadı.' });
        return;
      }
      let accountSharedData = account.sync;
      if (request.method === 'GET') {
        respondJson(response, 200, accountSharedData);
        return;
      }
      if (request.method !== 'PUT') {
        respondJson(response, 405, { error: 'Method not allowed.' });
        return;
      }

      try {
        const body = JSON.parse(await readRequestBody(request));
        if (!body || !body.data || !body.data.localStorage
          || typeof body.data.localStorage !== 'object' || Array.isArray(body.data.localStorage)
          || !Array.isArray(body.data.notes)) {
          respondJson(response, 400, { error: 'Invalid sync data.' });
          return;
        }
        if (body.force !== true && body.revision !== accountSharedData.revision) {
          respondJson(response, 409, { error: 'Shared data changed on another device.', revision: accountSharedData.revision });
          return;
        }
        const nextState = { revision: accountSharedData.revision + 1, data: body.data };
        account.sync = nextState;
        await saveJson(ACCOUNT_FILE, accounts);
        respondJson(response, 200, { revision: nextState.revision });
      } catch (error) {
        if (error instanceof SyntaxError) {
          respondJson(response, 400, { error: 'Invalid JSON.' });
          return;
        }
        console.error('Senkronizasyon verisi kaydedilemedi:', error);
        respondJson(response, 500, { error: 'Senkronizasyon verisi kaydedilemedi.' });
      }
      return;
    }
    if (pathname.startsWith('/api/')) {
      respondJson(response, 404, { error: 'Not found.' });
      return;
    }
    serveStatic(request, response, pathname);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Yörünge sunucusu başladı (port ${PORT}).`);
    const addresses = getLocalAddresses();
    if (addresses.length) addresses.forEach((address) => console.log(`Adres: http://${address}:${PORT}/`));
    else console.log(`Adres: http://127.0.0.1:${PORT}/`);
    console.log(`Eşitleme kodu: ${token}`);
    console.log('Bu kodu ev ağının dışındaki kişilerle paylaşma. Durdurmak için Ctrl+C.');
  });
}

startServer().catch((error) => {
  console.error('Sunucu başlatılamadı:', error);
  process.exitCode = 1;
});
