import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, test } from 'node:test';

const REPOSITORY = join(import.meta.dirname, '..');
const root = mkdtempSync(join(tmpdir(), 'validate-'));
after(() => rmSync(root, { recursive: true, force: true }));

function write(path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content));
}

function validate(manifestFields, entryFields) {
  write('.claude-plugin/marketplace.json', {
    name: 'test',
    owner: { name: 'Test' },
    plugins: [{ name: 'demo', source: './plugins/demo', description: 'Demo', ...entryFields }],
  });
  write('plugins/demo/.claude-plugin/plugin.json', {
    name: 'demo',
    version: '1.0.0',
    ...manifestFields,
  });
  return spawnSync('node', ['scripts/validate.mjs'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, BASE_REF: '', PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}` },
  });
}

cpSync(join(REPOSITORY, 'scripts'), join(root, 'scripts'), { recursive: true });
symlinkSync(join(REPOSITORY, 'node_modules'), join(root, 'node_modules'));
write('plugins/demo/README.md', '# Demo');
write('bin/claude', '#!/bin/sh\nexit 0\n');
spawnSync('chmod', ['+x', join(root, 'bin/claude')]);

test('accepts a plugin with standard folders', () => {
  const result = validate({}, {});
  assert.equal(result.status, 0, result.stderr);
});

test('rejects component fields in plugin.json', () => {
  for (const field of ['hooks', 'mcpServers', 'experimental']) {
    const result = validate({ [field]: {} }, {});
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(`plugins/demo/.claude-plugin/plugin.json: "${field}" is not allowed`));
  }
});

test('rejects component fields in a marketplace entry', () => {
  const result = validate({}, { skills: './extra' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /marketplace\.json \(demo\): "skills" is not allowed/);
});
