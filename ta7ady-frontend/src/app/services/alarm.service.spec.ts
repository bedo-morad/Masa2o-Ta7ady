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

  function installFakeAudioContext(): {
    oscillators: { type: OscillatorType }[];
    contextsCreated: () => number;
  } {
    let contextsCreated = 0;
    const oscillators: { type: OscillatorType }[] = [];
    class FakeAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};
      resume(): Promise<void> {
        return Promise.resolve();
      }
      createOscillator() {
        const oscillator = {
          connect: () => undefined,
          start: () => undefined,
          stop: () => undefined,
          frequency: { value: 0 },
          type: '' as OscillatorType,
        };
        oscillators.push(oscillator);
        return oscillator;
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
    return { oscillators, contextsCreated: () => contextsCreated };
  }

  function removeFakeAudioContext(): void {
    Reflect.deleteProperty(window, 'AudioContext');
  }

  it('paces the gong slower so it can ring', () => {
    expect(alarm.timingFor('gong').step).toBeGreaterThan(alarm.timingFor('triplet').step);
    expect(alarm.timingFor('gong').dur).toBeGreaterThan(alarm.timingFor('classic').dur);
  });

  it('play() with volume 0 creates no audio context or oscillator', () => {
    settings.setAlarmVolume(0);
    const fake = installFakeAudioContext();
    try {
      alarm.play();
      expect(fake.contextsCreated()).toBe(0);
      expect(fake.oscillators).toHaveLength(0);
    } finally {
      removeFakeAudioContext();
    }
  });

  it('uses a soft sine wave for every sound', () => {
    settings.setAlarmVolume(5);
    const fake = installFakeAudioContext();
    try {
      for (const id of ['classic', 'triplet', 'gong'] as const) {
        settings.setAlarmSound(id);
        fake.oscillators.length = 0;
        alarm.play();
        expect(fake.oscillators.length).toBeGreaterThan(0);
        expect(fake.oscillators.every((oscillator) => oscillator.type === 'sine')).toBe(true);
      }
    } finally {
      removeFakeAudioContext();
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
