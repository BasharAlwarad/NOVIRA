// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('@/lib/analytics', () => ({ track: (...args: unknown[]) => track(...args) }));

import { TrackOnce } from './track-once';

describe('TrackOnce', () => {
  beforeEach(() => {
    track.mockClear();
    window.localStorage.clear();
  });

  it('sends the event the first time only, in this browser', () => {
    const first = render(<TrackOnce event="Trial ended seen" />);
    first.unmount();
    render(<TrackOnce event="Trial ended seen" />);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('Trial ended seen');
  });
});
