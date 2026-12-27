import assert from 'node:assert/strict';

const PROJECT = 'caresetu-demo-test';
const BASE = `http://127.0.0.1:8099/v1/projects/${PROJECT}/databases/(default)/documents`;

function toB64Url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function makeEmulatorJwt(claims) {
  const header = toB64Url({ alg: 'none', typ: 'JWT' });
  const now = Math.floor(Date.now() / 1000);
  const payload = toB64Url({
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    auth_time: now,
    iat: now,
    exp: now + 3600,
    sub: claims.uid,
    user_id: claims.uid,
    ...claims,
  });
  return `${header}.${payload}.`;
}

async function seedDoc(docPath, fields) {
  const res = await fetch(`${BASE}/${docPath}`, {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer owner',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });
  assert.equal(res.status, 200, `Seed failed for ${docPath}: ${await res.text()}`);
}

async function readDoc(docPath, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return fetch(`${BASE}/${docPath}`, { method: 'GET', headers });
}

async function writeDoc(docPath, fields, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${BASE}/${docPath}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields }),
  });
}

async function main() {
  await seedDoc('households/fam-a', {
    id: { stringValue: 'fam-a' },
    name: { stringValue: 'Sharma Home' },
  });
  await seedDoc('households/fam-a/members/uid-cg-a1', {
    id: { stringValue: 'cg-a1' },
    firebase_uid: { stringValue: 'uid-cg-a1' },
    role: { stringValue: 'caregiver' },
    active: { booleanValue: true },
  });
  await seedDoc('households/fam-a/members/uid-elder-a1', {
    id: { stringValue: 'elder-a1' },
    firebase_uid: { stringValue: 'uid-elder-a1' },
    role: { stringValue: 'older_adult' },
    active: { booleanValue: true },
  });
  await seedDoc('households/fam-a/members/uid-revoked-a', {
    id: { stringValue: 'rev-a' },
    firebase_uid: { stringValue: 'uid-revoked-a' },
    role: { stringValue: 'caregiver' },
    active: { booleanValue: false },
  });
  await seedDoc('households/fam-a/tasks/task-a1', {
    id: { stringValue: 'task-a1' },
    title: { stringValue: 'Morning stretch' },
  });
  await seedDoc('households/fam-a/record_book/rec-a1', {
    id: { stringValue: 'rec-a1' },
    seq: { integerValue: '1' },
  });
  await seedDoc('households/fam-b/members/uid-cg-b1', {
    id: { stringValue: 'cg-b1' },
    firebase_uid: { stringValue: 'uid-cg-b1' },
    role: { stringValue: 'caregiver' },
    active: { booleanValue: true },
  });

  const cgAToken = makeEmulatorJwt({ uid: 'uid-cg-a1', role: 'caregiver', household_id: 'fam-a' });
  const elderAToken = makeEmulatorJwt({ uid: 'uid-elder-a1', role: 'older_adult', household_id: 'fam-a' });
  const revokedAToken = makeEmulatorJwt({ uid: 'uid-revoked-a', role: 'caregiver', household_id: 'fam-a' });
  const cgBToken = makeEmulatorJwt({ uid: 'uid-cg-b1', role: 'caregiver', household_id: 'fam-b' });

  const unauthRead = await readDoc('households/fam-a/tasks/task-a1', null);
  assert.equal(unauthRead.status, 403, 'Unauthenticated read must fail');

  const crossFamilyRead = await readDoc('households/fam-a/tasks/task-a1', cgBToken);
  assert.equal(crossFamilyRead.status, 403, 'Cross-family read must be denied');

  const revokedRead = await readDoc('households/fam-a/tasks/task-a1', revokedAToken);
  assert.equal(revokedRead.status, 403, 'Revoked member read must be denied');

  const elderTaskRead = await readDoc('households/fam-a/tasks/task-a1', elderAToken);
  assert.equal(elderTaskRead.status, 200, 'Elder should read own household task');

  const elderTaskWrite = await writeDoc(
    'households/fam-a/tasks/task-a2',
    { title: { stringValue: 'Unauthorized edit' } },
    elderAToken,
  );
  assert.equal(elderTaskWrite.status, 403, 'Elder cannot write tasks directly');

  const elderRecordRead = await readDoc('households/fam-a/record_book/rec-a1', elderAToken);
  assert.equal(elderRecordRead.status, 403, 'Elder cannot read caregiver record book');

  const cgTaskRead = await readDoc('households/fam-a/tasks/task-a1', cgAToken);
  assert.equal(cgTaskRead.status, 200, 'Caregiver should read own household task');

  const clientRecordBookWrite = await writeDoc(
    'households/fam-a/record_book/rec-client',
    { seq: { integerValue: '2' } },
    cgAToken,
  );
  assert.equal(clientRecordBookWrite.status, 403, 'Client direct write to record_book must be denied');

  console.log('ALL 8 FIRESTORE RULES EMULATOR ASSERTIONS PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
