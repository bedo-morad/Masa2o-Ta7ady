import { attributionDeltas, signed } from './attribution.component';
import { rankValue, teamContribution, trioHolder } from './rank-points';

describe('rankValue', () => {
  it('ranks 1-10 score their rank', () => {
    expect(rankValue(1)).toBe(1);
    expect(rankValue(5)).toBe(5);
    expect(rankValue(10)).toBe(10);
  });

  it('ranks 11/12/13 score negative', () => {
    expect(rankValue(11)).toBe(-1);
    expect(rankValue(12)).toBe(-2);
    expect(rankValue(13)).toBe(-3);
  });
});

describe('trioHolder + teamContribution', () => {
  it('no trio without all three negative ranks', () => {
    expect(trioHolder({ 11: 'A', 12: 'A' })).toBeNull();
    expect(trioHolder({ 11: 'A', 12: 'A', 13: 'B' })).toBeNull();
  });

  it('holding 11+12+13 flips the trio to +6', () => {
    const m = { 11: 'A', 12: 'A', 13: 'A' } as const;
    expect(trioHolder(m)).toBe('A');
    expect(teamContribution(m, 'A')).toBe(6);
    expect(teamContribution(m, 'B')).toBe(0);
  });

  it('trio bonus stacks with positive ranks', () => {
    const m = { 10: 'B', 11: 'B', 12: 'B', 13: 'B' } as const;
    expect(teamContribution(m, 'B')).toBe(16);
  });

  it('split negatives score naive values only', () => {
    const m = { 11: 'A', 12: 'B', 13: 'A' } as const;
    expect(teamContribution(m, 'A')).toBe(-4);
    expect(teamContribution(m, 'B')).toBe(-2);
  });
});

describe('attributionDeltas', () => {
  it('assigns full points to the picked team', () => {
    expect(attributionDeltas(7, null, 'A')).toEqual({ deltaA: 7, deltaB: 0 });
    expect(attributionDeltas(1, null, 'B')).toEqual({ deltaA: 0, deltaB: 1 });
  });

  it('unassign reverses the exact points', () => {
    expect(attributionDeltas(7, 'A', null)).toEqual({ deltaA: -7, deltaB: 0 });
    expect(attributionDeltas(-2, 'B', null)).toEqual({ deltaA: 0, deltaB: 2 });
  });

  it('switching teams reverses one side and adds the other', () => {
    expect(attributionDeltas(5, 'A', 'B')).toEqual({ deltaA: -5, deltaB: 5 });
    expect(attributionDeltas(-3, 'B', 'A')).toEqual({ deltaA: -3, deltaB: 3 });
  });

  it('assign + unassign nets to zero', () => {
    const a = attributionDeltas(10, null, 'A');
    const b = attributionDeltas(10, 'A', null);
    expect(a.deltaA + b.deltaA).toBe(0);
  });
});

describe('signed', () => {
  it('formats with an explicit sign', () => {
    expect(signed(6)).toBe('+6');
    expect(signed(-3)).toBe('-3');
    expect(signed(0)).toBe('0');
  });
});
