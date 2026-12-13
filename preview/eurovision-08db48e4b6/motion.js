(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCMotion = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const now = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  const nextFrame = callback => typeof requestAnimationFrame === 'function' ? requestAnimationFrame(callback) : setTimeout(callback, 1000/60);
  const cancelFrame = handle => typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(handle) : clearTimeout(handle);
  const metadata = new Set(['offset', 'computedOffset', 'easing', 'composite']);

  function validRate(value) {
    const rate = Number(value);
    if (!Number.isFinite(rate) || rate <= 0) throw new RangeError('Playback rate must be a finite positive number.');
    return rate;
  }

  function finalStyles(keyframes) {
    const styles = {};
    if (Array.isArray(keyframes)) {
      for (const frame of keyframes) {
        for (const [key, value] of Object.entries(frame)) if (!metadata.has(key)) styles[key] = value;
      }
    } else {
      for (const [key, value] of Object.entries(keyframes || {})) {
        if (!metadata.has(key)) styles[key] = Array.isArray(value) ? value[value.length - 1] : value;
      }
    }
    return styles;
  }

  function applyFinalStyles(element, keyframes) {
    for (const [key, value] of Object.entries(finalStyles(keyframes))) {
      if (value === undefined || value === null) continue;
      const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
      element.style.setProperty(property, String(value));
    }
  }

  class Controller {
    constructor({rate = 1, reduced = false} = {}) {
      this._rate = validRate(rate);
      this._paused = false;
      this._operations = new Set();
      // A board entrance schedules hundreds of compositor-only effects.
      // Sample only the ones painting canvas or rolling scores each frame.
      this._observers = new Set();
      this._frameHandle = null;
      this.reduced = Boolean(reduced);
    }

    get paused() { return this._paused; }
    get rate() { return this._rate; }
    get activeCount() { return this._operations.size; }

    _consumeWait(operation) {
      if (operation.startedAt !== null) {
        operation.remaining = Math.max(0, operation.remaining - (now() - operation.startedAt) * this._rate);
        operation.startedAt = null;
      }
      if (operation.timer !== null) clearTimeout(operation.timer);
      operation.timer = null;
    }

    _scheduleWait(operation) {
      if (this._paused || operation.settled) return;
      operation.startedAt = now();
      operation.timer = setTimeout(() => operation.finish(true), operation.remaining / this._rate);
    }

    wait(baseMs) {
      const duration = Number(baseMs);
      if (!Number.isFinite(duration) || duration < 0) throw new RangeError('Wait duration must be finite and non-negative.');
      return new Promise(resolve => {
        const operation = {kind: 'wait', remaining: duration, startedAt: null, timer: null, settled: false};
        operation.finish = completed => {
          if (operation.settled) return;
          operation.settled = true;
          this._consumeWait(operation);
          this._operations.delete(operation);
          resolve(completed);
        };
        this._operations.add(operation);
        this._scheduleWait(operation);
      });
    }

    // Canvas particles and score ink sample the same native animation time
    // as the compositor. One frame callback serves every active observer.
    _drawFrame(operation, end = false) {
      if (!operation.onFrame || operation.settled) return;
      const elapsed = end ? operation.duration : Math.max(0, Math.min(operation.duration,
        Number(operation.animation.currentTime || 0) - operation.delay));
      try { operation.onFrame(elapsed); }
      catch (error) { operation.finish(false, error); }
    }

    _scheduleFrame() {
      if (this._paused || this._frameHandle !== null || !this._observers.size) return;
      this._frameHandle = nextFrame(() => {
        this._frameHandle = null;
        if (this._paused) return;
        for (const operation of this._observers) this._drawFrame(operation);
        this._scheduleFrame();
      });
    }

    _stopFrame() {
      if (this._frameHandle !== null) cancelFrame(this._frameHandle);
      this._frameHandle = null;
    }

    animate(element, keyframes, options = {}) {
      const timing = typeof options === 'number' ? {duration: options} : {...options};
      const onFrame = timing.onFrame; delete timing.onFrame;
      const commitStyles = timing.commitStyles !== false; delete timing.commitStyles;
      // Reading holds use wait(); only movement and its native delays collapse.
      if (this.reduced) Object.assign(timing, {duration: 1, delay: 0, endDelay: 0, iterations: 1});
      timing.fill = 'forwards';
      let animation;
      try {
        animation = element.animate(keyframes, timing);
        animation.playbackRate = this._rate;
        if (this._paused) animation.pause();
      } catch (error) {
        return Promise.reject(error);
      }
      return new Promise((resolve, reject) => {
        const operation = {kind: 'animation', animation, settled: false, onFrame, duration: Number(timing.duration || 0), delay: Number(timing.delay || 0)};
        operation.finish = (completed, error) => {
          if (operation.settled) return;
          if (completed && onFrame) {
            try { onFrame(operation.duration); } catch (failure) { completed=false; error=failure; }
          }
          operation.settled = true;
          this._operations.delete(operation);
          if (this._observers.delete(operation) && !this._observers.size) this._stopFrame();
          if (completed) {
            try {
              // Fully specified replacement cues can hand off directly to their
              // endpoint without synchronously resolving the whole effect stack.
              if (commitStyles && typeof animation.commitStyles === 'function') animation.commitStyles();
              // A nested compositor effect can commit a stale intermediate
              // style in WebKit. Explicit endpoints make the handoff exact.
              applyFinalStyles(element, keyframes);
            } catch {
              // Detached/hidden elements can reject commitStyles; keep the
              // explicit final frame without retaining a finished animation.
              try { applyFinalStyles(element, keyframes); } catch {}
            }
          }
          try { animation.cancel(); } catch {}
          if (error) reject(error); else resolve(completed);
        };
        this._operations.add(operation);
        // Attach both outcomes immediately: cancel() rejects native finished.
        // Event-handler properties belonging to callers are never replaced.
        animation.finished.then(() => operation.finish(true), () => operation.finish(false));
        if (onFrame) {
          this._observers.add(operation);
          this._drawFrame(operation);
          this._scheduleFrame();
        }
      });
    }

    pause() {
      if (this._paused) return;
      this._paused = true;
      this._stopFrame();
      for (const operation of this._operations) {
        if (operation.kind === 'wait') this._consumeWait(operation);
        else {try { operation.animation.pause(); } catch {} this._drawFrame(operation);}
      }
    }

    resume() {
      if (!this._paused) return;
      this._paused = false;
      for (const operation of this._operations) {
        if (operation.kind === 'wait') this._scheduleWait(operation);
        else try { operation.animation.play(); } catch {}
      }
      this._scheduleFrame();
    }

    setRate(value) {
      const rate = validRate(value);
      // Consume elapsed logical time at the old rate before changing it.
      for (const operation of this._operations) if (operation.kind === 'wait') this._consumeWait(operation);
      this._rate = rate;
      for (const operation of this._operations) {
        if (operation.kind === 'wait') this._scheduleWait(operation);
        else operation.animation.playbackRate = rate;
      }
    }

    cancel() {
      for (const operation of [...this._operations]) operation.finish(false);
    }
  }

  return Object.freeze({Controller});
});
