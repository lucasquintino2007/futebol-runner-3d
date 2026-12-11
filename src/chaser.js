/**
 * Zagueiro adversário perseguidor.
 */
(function (App) {
  const { CONFIG, buildFootballerRig } = App;

  class ChaserController {
    constructor(scene) {
      this.scene = scene;
      this.rig = buildFootballerRig(CONFIG.visuals.chaser, 1.07);
      this.scene.add(this.rig.root);
      this.reset();
    }

    reset() {
      this.x = 0;
      this.z = 4.6;
      this.y = 0;
      this.runCycle = 0;
      this.tackling = false;
      this.tackleTimer = 0;
      this.rig.root.position.set(0, 0, this.z);
      this.rig.body.rotation.set(0, 0, 0);
      this.rig.body.position.set(0, 0, 0);
    }

    triggerTackle() {
      this.tackling = true;
      this.tackleTimer = 0;
    }

    update(dt, speed, player) {
      this.runCycle += dt * speed * 0.58;
      this.x += (player.x - this.x) * Math.min(1, 8.5 * dt);

      if (this.tackling) {
        this.tackleTimer += dt;
        this.z += (0.55 - this.z) * Math.min(1, 14 * dt);
        this.rig.root.position.set(this.x, 0, this.z);

        this.rig.body.position.y = -0.45;
        this.rig.body.rotation.x = 0.88;
        this.rig.leftLeg.rotation.x = -0.95;
        this.rig.rightLeg.rotation.x = 0.35;
        this.rig.leftArm.rotation.x = -0.7;
        this.rig.rightArm.rotation.x = 0.5;
        return;
      }

      const desiredZ = player.stumbleTimer > 0 ? 1.85 : 4.55;
      this.z += (desiredZ - this.z) * Math.min(1, 5.5 * dt);

      const desiredY = player.y * 0.72;
      this.y += (desiredY - this.y) * Math.min(1, 10 * dt);

      this.rig.root.position.set(this.x, this.y, this.z);

      const swing = Math.sin(this.runCycle) * 0.95;
      this.rig.body.position.y = Math.abs(Math.cos(this.runCycle)) * 0.08;
      this.rig.body.rotation.x = player.stumbleTimer > 0 ? 0.25 : 0.16;
      this.rig.body.rotation.z = THREE.MathUtils.clamp(-(player.x - this.x) * 0.15, -0.25, 0.25);

      this.rig.leftLeg.rotation.x = swing;
      this.rig.rightLeg.rotation.x = -swing;
      this.rig.leftArm.rotation.x = -swing * 0.85;
      this.rig.rightArm.rotation.x = swing * 0.85;
    }
  }

  App.ChaserController = ChaserController;
})(window.FutebolRunner);
