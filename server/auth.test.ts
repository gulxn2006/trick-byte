import test from 'node:test';
import assert from 'node:assert/strict';
import {
  constantTimeEqualStrings,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth.ts';

test('hashPassword and verifyPassword validate matching passwords and reject wrong ones', () => {
  const hash = hashPassword('MySuperSecurePass!99');
  assert.ok(hash.startsWith('scrypt:'));
  assert.equal(verifyPassword('MySuperSecurePass!99', hash), true);
  assert.equal(verifyPassword('WrongPassword', hash), false);
  assert.equal(verifyPassword('MySuperSecurePass!99', 'invalid-format'), false);
});

test('signSessionToken and verifySessionToken enforce signature and expiration', () => {
  const secret = 'test-signing-secret-32-bytes-long!';
  const now = 1_700_000_000_000;
  const token = signSessionToken('gulshan_admin', secret, 600, now);

  const valid = verifySessionToken(token, secret, now + 100_000);
  assert.ok(valid);
  assert.equal(valid.sub, 'gulshan_admin');

  // Tampered payload/signature rejected
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifySessionToken(tampered, secret, now + 100_000), null);

  // Wrong secret rejected
  assert.equal(verifySessionToken(token, 'different-secret', now + 100_000), null);

  // Expired token rejected
  assert.equal(verifySessionToken(token, secret, now + 700_000), null);
});

test('constantTimeEqualStrings compares safely regardless of length', () => {
  assert.equal(constantTimeEqualStrings('admin_user', 'admin_user'), true);
  assert.equal(constantTimeEqualStrings('admin_user', 'admin'), false);
});
