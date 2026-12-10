import { TestBed } from '@angular/core/testing';
import { AlarmService } from './alarm.service';
import { SettingsService } from './settings.service';

describe('AlarmService', () => {
  let alarm: AlarmService;
  let settings: SettingsService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({}).compileComponents();
    alarm = TestBed.inject(AlarmService);
    settings = TestBed.inject(SettingsService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('maps volume to gain: 0 mutes, 5 is normal, 10 stays sane', () => {
    expect(alarm.gainFor(0)).toBe(0);
    expect(alarm.gainFor(5)).toBeCloseTo(0.28, 5);
    expect(alarm.gainFor(10)).toBeCloseTo(0.5, 5);
    expect(alarm.gainFor(10)).toBeLessThanOrEqual(0.5);
  });

  it('knows the three patterns (classic untouched)', () => {
    expect(alarm.patternFor('classic')).toEqual([660, 520, 660]);
    expect(alarm.patternFor('triplet')).toEqual([659.25, 783.99, 1046.5]);
    expect(alarm.patternFor('gong')).toEqual([220, 277.18]);
  });

  it('play() with volume 0 creates no audio context or oscillator', () => {
    settings.setAlarmVolume(0);
    let contextsCreated = 0;
    let oscillatorsCreated = 0;
    class FakeAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};
      resume(): Promise<void> {
        return Promise.resolve();
      }
      createOscillator() {
        oscillatorsCreated++;
        return {
          connect: () => undefined,
          start: () => undefined,
          stop: () => undefined,
          frequency: { value: 0 },
          type: 'sine' as OscillatorType,
        };
      }
      createGain() {
        return {
          connect: () => undefined,
          gain: {
            setValueAtTime: () => undefined,
            exponentialRampToValueAtTime: () => undefined,
          },
        };
      }
      constructor() {
        contextsCreated++;
      }
    }
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: FakeAudioContext,
    });
    try {
      alarm.play();
      expect(contextsCreated).toBe(0);
      expect(oscillatorsCreated).toBe(0);
    } finally {
      Reflect.deleteProperty(window, 'AudioContext');
    }
  });

  it('play() does not throw for any sound, even without Web Audio', () => {
    for (const id of ['classic', 'triplet', 'gong'] as const) {
      settings.setAlarmSound(id);
      settings.setAlarmVolume(5);
      expect(() => alarm.play()).not.toThrow();
    }
  });
});
