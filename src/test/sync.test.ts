import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSeedState } from '../lib/seed';
import { syncNow, validateSyncConfig, type SyncConfig } from '../lib/sync';

const PORT = 8799;
const dataDirPromise = mkdtemp(path.join(tmpdir(), 'pelemele-sync-'));
let child: ChildProcess | undefined;
let dataDir = '';

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/health`);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('sync server did not start');
}

beforeAll(async () => {
  dataDir = await dataDirPromise;
  child = spawn(process.execPath, ['server/index.mjs', '--port', String(PORT), '--data', dataDir], {
    cwd: process.cwd(),
    stdio: 'ignore',
  });
  await waitForServer();
}, 20_000);

afterAll(async () => {
  child?.kill();
  await rm(dataDir, { recursive: true, force: true });
});

describe('sync client ↔ room server', () => {
  it('validates configuration before touching the network', () => {
    expect(validateSyncConfig({ enabled: true, url: 'not-a-url', room: 'abc', key: 'secret1' })).toBeTruthy();
    expect(validateSyncConfig({ enabled: true, url: 'http://localhost:8787', room: 'a', key: 'secret1' })).toBeTruthy();
    expect(validateSyncConfig({ enabled: true, url: 'http://localhost:8787', room: 'ok-room', key: '123' })).toBeTruthy();
    expect(validateSyncConfig({ enabled: true, url: 'http://localhost:8787', room: 'ok-room', key: 'secret1' })).toBeNull();
  });

  it('creates a room, pushes local edits and merges another device', async () => {
    const config: SyncConfig = {
      enabled: true,
      url: `http://127.0.0.1:${PORT}`,
      room: `integration-${Date.now().toString(36)}`,
      key: 'family-secret',
    };

    const first = createSeedState(new Date(2026, 10, 19, 9, 0));
    first.isSample = false;
    const created = await syncNow(config, first);
    expect(created.created).toBe(true);
    expect(created.revision).toBe(1);

    const uploaded = await syncNow(config, {
      ...first,
      familyName: '小满一家（已同步）',
      events: first.events.map((event) =>
        event.title === '溪边露营' ? { ...event, notes: '带上新买的灯' } : event,
      ),
      updatedAt: new Date().toISOString(),
    });
    expect(uploaded.revision).toBe(2);

    const secondDevice = createSeedState(new Date(2026, 10, 19, 10, 0));
    secondDevice.isSample = false;
    secondDevice.events = secondDevice.events.filter((event) => event.title !== '电影夜 · 客厅');
    secondDevice.familyName = '小满一家（手机）';
    secondDevice.prefsUpdatedAt = new Date(Date.now() + 5000).toISOString();
    secondDevice.updatedAt = secondDevice.prefsUpdatedAt;
    const pulled = await syncNow(config, secondDevice);
    expect(pulled.state.familyName).toBe('小满一家（手机）');
    expect(pulled.state.events.some((event) => event.notes === '带上新买的灯')).toBe(true);
  }, 20_000);

  it('never merges the random demo events of a new device into a real room', async () => {
    const config: SyncConfig = {
      enabled: true,
      url: `http://127.0.0.1:${PORT}`,
      room: `adopt-${Date.now().toString(36)}`,
      key: 'family-secret',
    };

    const real = createSeedState(new Date(2026, 10, 19, 9, 0));
    real.isSample = false;
    real.familyName = '真实一家';
    const created = await syncNow(config, real);
    const eventCount = created.state.events.length;

    const freshPhone = createSeedState(new Date(2026, 10, 20, 9, 0));
    expect(freshPhone.isSample).toBe(true);
    const adopted = await syncNow(config, freshPhone);
    expect(adopted.state.familyName).toBe('真实一家');
    expect(adopted.state.events.length).toBe(eventCount);
    expect(adopted.state.isSample).toBe(false);
  }, 20_000);

  it('strips per-device Google account identity from server payloads and avoids revision ping-pong', async () => {
    const config: SyncConfig = {
      enabled: true,
      url: `http://127.0.0.1:${PORT}`,
      room: `oauth-${Date.now().toString(36)}`,
      key: 'family-secret',
    };

    const momDevice = createSeedState(new Date(2026, 10, 19, 9, 0));
    momDevice.isSample = false;
    momDevice.google.connectedMemberId = 'm-mom';
    momDevice.google.account = 'mom@gmail.com';
    momDevice.google.accountName = 'Mom';
    momDevice.google.accountPicture = 'https://example.com/mom.png';

    const created = await syncNow(config, momDevice);
    expect(created.revision).toBe(1);
    expect(created.state.google.account).toBe('mom@gmail.com');

    // Server copy must not store device-local OAuth identity
    const raw = await fetch(`${config.url}/api/rooms/${config.room}`, {
      headers: { 'x-family-key': config.key },
    });
    const remoteJson = (await raw.json()) as { revision: number; state: typeof momDevice };
    expect(remoteJson.state.google.connectedMemberId).toBeNull();
    expect(remoteJson.state.google.account).toBeNull();
    expect(remoteJson.state.google.accountName).toBeNull();
    expect(remoteJson.state.google.accountPicture).toBeNull();

    // Another device with Dad logged in should not bump revision when nothing else changed
    const dadDevice = structuredClone(momDevice);
    dadDevice.google.connectedMemberId = 'm-dad';
    dadDevice.google.account = 'dad@gmail.com';
    dadDevice.google.accountName = 'Dad';
    dadDevice.google.accountPicture = 'https://example.com/dad.png';

    const syncedDad = await syncNow(config, dadDevice);
    expect(syncedDad.revision).toBe(1);
    expect(syncedDad.state.google.account).toBe('dad@gmail.com');
  }, 20_000);

  it('serializes concurrent PUTs on the same room so one wins and the other gets 409', async () => {
    const room = `race-${Date.now().toString(36)}`;
    const key = 'family-secret';
    const state = createSeedState(new Date(2026, 10, 19, 9, 0));
    state.isSample = false;

    const createRes = await fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-family-key': key },
      body: JSON.stringify({ baseRevision: 0, state }),
    });
    expect(createRes.status).toBe(201);

    const [resA, resB] = await Promise.all([
      fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-family-key': key },
        body: JSON.stringify({ baseRevision: 1, state: { ...state, familyName: 'A' } }),
      }),
      fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-family-key': key },
        body: JSON.stringify({ baseRevision: 1, state: { ...state, familyName: 'B' } }),
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([200, 409]);
  }, 20_000);

  it('returns 400 for malformed URL encoding and stays healthy', async () => {
    const bad = await fetch(`http://127.0.0.1:${PORT}/api/rooms/%E0%A4%A`);
    expect(bad.status).toBe(400);
    const health = await fetch(`http://127.0.0.1:${PORT}/health`);
    expect(health.status).toBe(200);
  }, 20_000);

  it('rate-limits repeated wrong-key attempts with 429', async () => {
    const room = `ratelimit-${Date.now().toString(36)}`;
    const state = createSeedState(new Date(2026, 10, 19, 9, 0));
    state.isSample = false;

    const createRes = await fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-family-key': 'correct-key' },
      body: JSON.stringify({ baseRevision: 0, state }),
    });
    expect(createRes.status).toBe(201);

    for (let i = 0; i < 10; i += 1) {
      const attempt = await fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
        headers: { 'x-family-key': 'wrong-key' },
      });
      expect(attempt.status).toBe(403);
    }

    const blocked = await fetch(`http://127.0.0.1:${PORT}/api/rooms/${room}`, {
      headers: { 'x-family-key': 'wrong-key' },
    });
    expect(blocked.status).toBe(429);
  }, 20_000);
});
