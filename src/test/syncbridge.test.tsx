import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSeedState } from '../lib/seed';
import type { AppState, FamilyEvent } from '../lib/types';
import * as syncLib from '../lib/sync';
import { FamilyProvider, useFamily } from '../state/FamilyContext';
import { SyncBridge } from '../state/SyncBridge';

function makeEvent(id: string, title: string, stamp: string): FamilyEvent {
  return {
    id,
    title,
    kind: 'outing',
    start: '2026-11-21T02:00:00.000Z',
    end: '2026-11-21T04:00:00.000Z',
    allDay: false,
    memberIds: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
}

function Harness({ onCreate }: { onCreate: () => void }) {
  const { state, dispatch } = useFamily();
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          onCreate();
          dispatch({
            type: 'event/upsert',
            event: makeEvent('local-inflight', '本地新活动', '2026-12-01T10:00:00.000Z'),
          });
        }}
      >
        add-local
      </button>
      <ul data-testid="titles">
        {state.events
          .filter((e) => !e.deletedAt)
          .map((e) => (
            <li key={e.id}>{e.title}</li>
          ))}
      </ul>
    </div>
  );
}

describe('SyncBridge', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('merges instead of overwriting local edits made while a sync is in flight', async () => {
    syncLib.saveSyncConfig({
      enabled: true,
      url: 'http://127.0.0.1:8787',
      room: 'test-room',
      key: 'secret-key',
    });

    let resolveSync!: (value: syncLib.SyncResult) => void;
    const syncPromise = new Promise<syncLib.SyncResult>((resolve) => {
      resolveSync = resolve;
    });
    vi.spyOn(syncLib, 'syncNow').mockImplementationOnce(() => syncPromise);

    const initial = createSeedState(new Date(2026, 10, 19, 9, 0));
    initial.isSample = false;

    const remoteState: AppState = {
      ...structuredClone(initial),
      events: [...initial.events, makeEvent('remote-event', '远端活动', '2026-12-01T09:00:00.000Z')],
    };

    const clicked = vi.fn();
    render(
      <FamilyProvider initialState={initial}>
        <SyncBridge />
        <Harness onCreate={clicked} />
      </FamilyProvider>,
    );

    // Edit locally while the initial syncNow call is still pending
    act(() => {
      screen.getByRole('button', { name: 'add-local' }).click();
    });
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(screen.getByText('本地新活动')).toBeInTheDocument();

    // Now resolve the in-flight sync with remoteState (which does not include 'local-inflight')
    await act(async () => {
      resolveSync({
        state: remoteState,
        revision: 2,
        created: false,
        remoteChanged: true,
      });
      await syncPromise;
    });

    // Both the in-flight local edit and the remote event must be present
    expect(screen.getByText('本地新活动')).toBeInTheDocument();
    expect(screen.getByText('远端活动')).toBeInTheDocument();
  });
});
