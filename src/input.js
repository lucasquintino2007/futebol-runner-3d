/**
 * Gerenciador unificado de entrada (Teclado no PC + Gestos Touch no Celular).
 */
(function (App) {
  class InputManager {
    constructor(targetElement, callbacks) {
      this.target = targetElement;
      this.callbacks = callbacks;

      this.touchActive = false;
      this.startX = 0;
      this.startY = 0;
      this.swipeConsumed = false;
      this.swipeThreshold = 26;

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onTouchStart = this._handleTouchStart.bind(this);
      this._onTouchMove = this._handleTouchMove.bind(this);
      this._onTouchEnd = this._handleTouchEnd.bind(this);

      window.addEventListener('keydown', this._onKeyDown);
      this.target.addEventListener('touchstart', this._onTouchStart, { passive: false });
      this.target.addEventListener('touchmove', this._onTouchMove, { passive: false });
      this.target.addEventListener('touchend', this._onTouchEnd, { passive: false });
      this.target.addEventListener('touchcancel', this._onTouchEnd, { passive: false });
    }

    _handleKeyDown(e) {
      const code = e.code;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.callbacks.onLeft?.();
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.callbacks.onRight?.();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          this.callbacks.onJump?.();
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.callbacks.onSlide?.();
          break;
        case 'KeyP':
        case 'Escape':
          this.callbacks.onPause?.();
          break;
        default:
          break;
      }
    }

    _handleTouchStart(e) {
      if (e.touches.length === 0) return;
      e.preventDefault();
      const t = e.touches[0];
      this.touchActive = true;
      this.swipeConsumed = false;
      this.startX = t.clientX;
      this.startY = t.clientY;
    }

    _handleTouchMove(e) {
      if (!this.touchActive || e.touches.length === 0) return;
      e.preventDefault();
      if (this.swipeConsumed) return;

      const t = e.touches[0];
      const dx = t.clientX - this.startX;
      const dy = t.clientY - this.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (Math.max(absX, absY) < this.swipeThreshold) return;

      this.swipeConsumed = true;

      if (absX > absY) {
        if (dx > 0) this.callbacks.onRight?.();
        else this.callbacks.onLeft?.();
      } else {
        if (dy < 0) this.callbacks.onJump?.();
        else this.callbacks.onSlide?.();
      }
    }

    _handleTouchEnd(e) {
      e.preventDefault();
      this.touchActive = false;
      this.swipeConsumed = false;
    }

    destroy() {
      window.removeEventListener('keydown', this._onKeyDown);
      this.target.removeEventListener('touchstart', this._onTouchStart);
      this.target.removeEventListener('touchmove', this._onTouchMove);
      this.target.removeEventListener('touchend', this._onTouchEnd);
      this.target.removeEventListener('touchcancel', this._onTouchEnd);
    }
  }

  App.InputManager = InputManager;
})(window.FutebolRunner);
