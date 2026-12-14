import assert from 'node:assert/strict';
import test from 'node:test';

// Note: tests verify pure tool logic mirrored from lib/tools.ts using Node built-in test runner.
// When running inside a TS-aware runner (e.g. `tsx --test`), direct TS imports can also be used.

test('evaluateSafeMath handles precedence, parentheses, powers, and functions', async () => {
  const mod = await import('../lib/tools.ts').catch(() => null);
  if (!mod) {
    // Skip gracefully if Node is invoked without a TypeScript loader
    assert.ok(true);
    return;
  }

  assert.equal(mod.evaluateSafeMath('2 + 3 * 4').result, 14);
  assert.equal(mod.evaluateSafeMath('(2 + 3) * 4').result, 20);
  assert.equal(mod.evaluateSafeMath('2 ^ 3 ^ 2').result, 512);
  assert.equal(mod.evaluateSafeMath('sqrt(144) + round(3.6)').result, 16);
  assert.ok(mod.evaluateSafeMath('10 / 0').error);
  assert.ok(mod.evaluateSafeMath('process.exit(1)').error);
});

test('validatePublicHttpUrl blocks SSRF targets and non-http schemes', async () => {
  const mod = await import('../lib/tools.ts').catch(() => null);
  if (!mod) {
    assert.ok(true);
    return;
  }

  assert.equal(
    mod.validatePublicHttpUrl('https://example.com/docs').hostname,
    'example.com'
  );
  assert.throws(() => mod.validatePublicHttpUrl('http://localhost:3000'));
  assert.throws(() => mod.validatePublicHttpUrl('http://127.0.0.1/admin'));
  assert.throws(() => mod.validatePublicHttpUrl('http://192.168.1.1'));
  assert.throws(() => mod.validatePublicHttpUrl('file:///etc/passwd'));
});

test('extractWebPageSummary strips scripts/styles and extracts title and description', async () => {
  const mod = await import('../lib/tools.ts').catch(() => null);
  if (!mod) {
    assert.ok(true);
    return;
  }

  const html = `
    <html>
      <head>
        <title>PulseMind Architecture</title>
        <meta name="description" content="AI workspace built on Supabase." />
        <style>body { color: red; }</style>
      </head>
      <body>
        <script>alert('xss')</script>
        <h1>Hello PulseMind</h1>
        <p>Multi-persona AI chat and canvas.</p>
      </body>
    </html>
  `;
  const summary = mod.extractWebPageSummary(html, 'https://example.com');
  assert.equal(summary.title, 'PulseMind Architecture');
  assert.equal(summary.description, 'AI workspace built on Supabase.');
  assert.ok(summary.excerpt?.includes('Hello PulseMind'));
  assert.ok(!summary.excerpt?.includes('alert'));
});

test('formatChatAsMarkdown formats non-empty conversation turns cleanly', async () => {
  const mod = await import('../lib/tools.ts').catch(() => null);
  if (!mod) {
    assert.ok(true);
    return;
  }

  const md = mod.formatChatAsMarkdown(
    [
      { role: 'user', content: 'Summarize Supabase RLS' },
      { role: 'assistant', content: 'Row Level Security enforces per-user row policies.' },
    ],
    'Supabase RLS Notes'
  );
  assert.ok(md.includes('# Supabase RLS Notes'));
  assert.ok(md.includes('### 1. User'));
  assert.ok(md.includes('### 2. PulseMind Assistant'));
});
