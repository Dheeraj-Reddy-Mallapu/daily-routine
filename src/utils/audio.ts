type CueTone = 'start' | 'tick' | 'switch' | 'complete' | 'pause' | 'test';

class CoachAudioEngine {
  private ctx: AudioContext | null = null;
  public soundEnabled = true;
  public voiceEnabled = false;
  private speechQueueTimer: number | null = null;

  private getOrCreateContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Must be called inside a user gesture handler to reliably unlock audio on
   * Chrome/Safari/Linux browsers, and awaits resume() before scheduling tones.
   */
  public async unlock(): Promise<boolean> {
    const ctx = this.getOrCreateContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  private playNote(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak = 0.36,
    type: OscillatorType = 'triangle',
  ) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Subtle octave shimmer so laptop/phone speakers reproduce the chime clearly
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);
    harmonicGain.gain.setValueAtTime(0.25, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.03);
    harmonic.stop(now + duration + 0.03);
  }

  public async cue(tone: CueTone, spokenText?: string) {
    if (this.soundEnabled) {
      const ready = await this.unlock();
      const ctx = this.ctx;
      if (ready && ctx) {
        switch (tone) {
          case 'test':
            this.playNote(ctx, 587.33, 0, 0.16, 0.36, 'triangle');
            this.playNote(ctx, 880, 0.1, 0.22, 0.4, 'triangle');
            break;
          case 'start':
            this.playNote(ctx, 523.25, 0, 0.16, 0.38, 'triangle');
            this.playNote(ctx, 783.99, 0.11, 0.24, 0.42, 'triangle');
            break;
          case 'tick':
            this.playNote(ctx, 740, 0, 0.12, 0.3, 'sine');
            break;
          case 'switch':
            this.playNote(ctx, 659.25, 0, 0.18, 0.38, 'triangle');
            this.playNote(ctx, 987.77, 0.13, 0.28, 0.42, 'triangle');
            this.vibrate(160);
            break;
          case 'complete':
            this.playNote(ctx, 523.25, 0, 0.22, 0.36, 'triangle');
            this.playNote(ctx, 659.25, 0.12, 0.22, 0.38, 'triangle');
            this.playNote(ctx, 783.99, 0.24, 0.34, 0.42, 'triangle');
            this.playNote(ctx, 1046.5, 0.36, 0.42, 0.36, 'sine');
            this.vibrate([120, 60, 180]);
            break;
          case 'pause':
            this.playNote(ctx, 440, 0, 0.14, 0.26, 'sine');
            break;
        }
      }
    }

    if (this.voiceEnabled && spokenText) {
      this.speak(spokenText);
    }
  }

  public speak(text: string, force = false) {
    if (
      (!this.voiceEnabled && !force) ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    try {
      const synth = window.speechSynthesis;
      if (this.speechQueueTimer !== null) {
        window.clearTimeout(this.speechQueueTimer);
      }
      // Workaround for Chromium dropping utterances when cancel() and speak() happen synchronously
      const wasSpeaking = synth.speaking || synth.pending;
      if (wasSpeaking) {
        synth.cancel();
      }
      const delay = wasSpeaking ? 60 : 0;
      this.speechQueueTimer = window.setTimeout(() => {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          const voices = synth.getVoices();
          const preferred =
            voices.find((v) => v.lang.startsWith('en') && v.localService) ||
            voices.find((v) => v.lang.startsWith('en'));
          if (preferred) utter.voice = preferred;
          utter.lang = 'en-US';
          utter.rate = 1.02;
          utter.pitch = 1.0;
          utter.volume = 1.0;
          synth.speak(utter);
        } catch {
          // ignore
        }
      }, delay);
    } catch {
      // Ignore speech synthesis errors on restricted platforms
    }
  }

  public vibrate(pattern: number | number[]) {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore
    }
  }
}

export const coachAudio = new CoachAudioEngine();
