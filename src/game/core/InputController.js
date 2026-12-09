export class InputController {
  constructor(domElement, callbacks = {}) {
    this.domElement = domElement;
    this.callbacks = callbacks;
    this.isLocked = false;
    this.rawInputPreferred = true;

    this.keys = new Set();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.pressedLeftThisFrame = false;
    this.pressedLeftExpireMs = 0;

    this._onPointerLockChange = this._onPointerLockChange.bind(this);
    this._onPointerLockError = this._onPointerLockError.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onContextMenu = (e) => e.preventDefault();

    this.attach();
  }

  setRawInputPreferred(enabled) {
    this.rawInputPreferred = Boolean(enabled);
  }

  attach() {
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', this._onPointerLockError);
    document.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.domElement?.addEventListener('contextmenu', this._onContextMenu);
  }

  detach() {
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    document.removeEventListener('pointerlockerror', this._onPointerLockError);
    document.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.domElement?.removeEventListener('contextmenu', this._onContextMenu);
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }
  }

  async requestLock() {
    if (!this.domElement) return;
    try {
      if (this.rawInputPreferred && this.domElement.requestPointerLock) {
        const maybePromise = this.domElement.requestPointerLock({
          unadjustedMovement: true,
        });
        if (maybePromise && typeof maybePromise.catch === 'function') {
          await maybePromise.catch(() => this.domElement.requestPointerLock());
        }
      } else {
        this.domElement.requestPointerLock();
      }
    } catch {
      try {
        this.domElement.requestPointerLock();
      } catch {
        // Ignore if user cancelled or browser blocked
      }
    }
  }

  exitLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  _onPointerLockChange() {
    this.isLocked = document.pointerLockElement === this.domElement;
    if (!this.isLocked) {
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.pressedLeftThisFrame = false;
      this.keys.clear();
      this.callbacks.onFireStateChange?.(false);
      this.callbacks.onADSChange?.(false);
    }
    this.callbacks.onLockChange?.(this.isLocked);
  }

  _onPointerLockError() {
    this.isLocked = false;
    this.callbacks.onLockChange?.(false);
  }

  _onMouseMove(e) {
    if (!this.isLocked) return;
    // Guard against occasional browser spike on lock engagement
    const dx = Math.max(-300, Math.min(300, e.movementX || 0));
    const dy = Math.max(-300, Math.min(300, e.movementY || 0));
    this.callbacks.onMouseMove?.(dx, dy);
  }

  _onMouseDown(e) {
    if (!this.isLocked) return;
    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.pressedLeftThisFrame = true;
      this.pressedLeftExpireMs = performance.now() + 90;
      this.callbacks.onFireStateChange?.(true);
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.callbacks.onADSChange?.(true);
    }
  }

  consumeFirePressed(now = performance.now()) {
    if (this.pressedLeftThisFrame && now <= this.pressedLeftExpireMs) {
      this.pressedLeftThisFrame = false;
      return true;
    }
    this.pressedLeftThisFrame = false;
    return false;
  }

  _onMouseUp(e) {
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.callbacks.onFireStateChange?.(false);
    } else if (e.button === 2) {
      this.mouseDownRight = false;
      this.callbacks.onADSChange?.(false);
    }
  }

  _onKeyDown(e) {
    if (!this.isLocked) return;
    const code = e.code;
    this.keys.add(code);

    if (code === 'KeyR') {
      this.callbacks.onReload?.();
    } else if (code === 'Digit1') {
      this.callbacks.onSwitchWeapon?.('vandal');
    } else if (code === 'Digit2') {
      this.callbacks.onSwitchWeapon?.('phantom');
    } else if (code === 'Digit3') {
      this.callbacks.onSwitchWeapon?.('ghost');
    } else if (code === 'Digit4') {
      this.callbacks.onSwitchWeapon?.('sheriff');
    } else if (code === 'KeyH') {
      this.callbacks.onToggleMinimalHud?.();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  getMovementVector() {
    let forward = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }
    return { forward, strafe };
  }

  isCrouching() {
    return this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
  }
}
