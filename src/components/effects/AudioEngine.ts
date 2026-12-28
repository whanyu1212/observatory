import { $audioEnabled } from '@/stores/osStore';
import { createSoundscape } from './soundscape';

class ObservatoryAudio {
  private ctx?: AudioContext;
  private mix?: ReturnType<typeof createSoundscape>;
  private timer?: number;
  private fadeTimer?: number;
  private reading = false;

  get active() {
    return this.ctx?.state === 'running' && $audioEnabled.get() && !document.hidden ? this.mix : undefined;
  }

  setReading(reading: boolean) {
    this.reading = reading;
    this.mix?.reading(reading);
  }

  private start = () => {
    if (!$audioEnabled.get() || document.hidden) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.mix = createSoundscape(this.ctx);
        this.mix.reading(this.reading);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      if (this.timer !== undefined || !this.mix) return;
      window.clearTimeout(this.fadeTimer);
      this.mix.fade(true);
      this.mix.schedule();
      // Only queue upcoming phrases here. Web Audio plays the notes even
      // during a long frame or when the 3D canvas is paused.
      this.timer = window.setInterval(this.mix.schedule, 2000);
    } catch {
      // Keep navigation usable on devices that block Web Audio.
      this.dispose();
    }
  };

  private dispose = () => {
    window.clearTimeout(this.fadeTimer);
    window.clearInterval(this.timer);
    this.timer = undefined;
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = undefined;
    this.mix = undefined;
  };

  private pause() {
    if (!this.ctx) return;
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.mix?.leaveScene();
    this.mix?.fade(false);
    window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      if (!$audioEnabled.get()) this.dispose();
      else if (document.hidden) void this.ctx?.suspend().catch(() => {});
    }, 75);
  }

  attach() {
    const gesture = (event: Event) => {
      // The sound button itself starts or stops audio in its click handler.
      if (event.target instanceof Element && event.target.closest('.obs-sound-control')) return;
      if (!this.active) this.start();
    };
    const visibility = () => {
      if (document.hidden) this.pause();
      else if (this.ctx) this.start();
    };
    // A saved preference alone must never unlock audio on page load.
    const unsubscribe = $audioEnabled.listen(enabled => {
      if (enabled) {
        this.start();
        this.mix?.engage();
      } else this.pause();
    });
    window.addEventListener('pointerdown', gesture);
    window.addEventListener('keydown', gesture);
    window.addEventListener('touchend', gesture);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', gesture);
      window.removeEventListener('keydown', gesture);
      window.removeEventListener('touchend', gesture);
      document.removeEventListener('visibilitychange', visibility);
      this.dispose();
    };
  }
}

export const soundEffects = new ObservatoryAudio();
