(function (App) {
  function bootstrap() {
    if (typeof window.THREE === 'undefined') {
      const banner = document.getElementById('error-banner');
      if (banner) {
        banner.textContent =
          'Não foi possível carregar o Three.js. Verifique sua conexão com a internet para carregar o motor 3D.';
        banner.classList.remove('hidden');
      }
      return;
    }

    const ui = {
      canvas: document.getElementById('game-canvas'),
      vignette: document.getElementById('vignette-overlay'),
      hud: document.getElementById('hud'),
      hudScore: document.getElementById('hud-score'),
      hudDistance: document.getElementById('hud-distance'),
      hudCoins: document.getElementById('hud-coins'),
      hudMultiplier: document.getElementById('hud-multiplier'),
      activePowerups: document.getElementById('active-powerups'),
      dangerBanner: document.getElementById('danger-banner'),

      btnSound: document.getElementById('btn-sound'),
      iconSound: document.getElementById('icon-sound'),
      btnPause: document.getElementById('btn-pause'),

      screenStart: document.getElementById('screen-start'),
      startBestScore: document.getElementById('start-best-score'),
      startTotalCoins: document.getElementById('start-total-coins'),
      btnPlay: document.getElementById('btn-play'),
      btnShop: document.getElementById('btn-shop'),
      btnLocker: document.getElementById('btn-locker'),

      screenPause: document.getElementById('screen-pause'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartPause: document.getElementById('btn-restart-pause'),
      btnSoundPause: document.getElementById('btn-sound-pause'),

      screenGameOver: document.getElementById('screen-gameover'),
      newRecordBadge: document.getElementById('new-record-badge'),
      gameoverReason: document.getElementById('gameover-reason'),
      finalScore: document.getElementById('final-score'),
      finalDistance: document.getElementById('final-distance'),
      finalCoins: document.getElementById('final-coins'),
      finalBest: document.getElementById('final-best'),
      btnRestart: document.getElementById('btn-restart'),
      btnMenu: document.getElementById('btn-menu'),

      screenShop: document.getElementById('screen-shop'),
      shopCoinsBalance: document.getElementById('shop-coins-balance'),
      shopFeedback: document.getElementById('shop-feedback'),
      btnShopToLocker: document.getElementById('btn-shop-to-locker'),
      btnShopBack: document.getElementById('btn-shop-back'),
      shopPlayersGrid: document.getElementById('shop-players-grid'),
      shopStadiumsGrid: document.getElementById('shop-stadiums-grid'),

      screenLocker: document.getElementById('screen-locker'),
      lockerCoinsBalance: document.getElementById('locker-coins-balance'),
      btnLockerToShop: document.getElementById('btn-locker-to-shop'),
      btnLockerBack: document.getElementById('btn-locker-back'),
      lockerPlayersGrid: document.getElementById('locker-players-grid'),
      lockerStadiumsGrid: document.getElementById('locker-stadiums-grid'),
    };

    try {
      window.__futebolGame = new App.FootballRunnerGame(ui);
    } catch (err) {
      const banner = document.getElementById('error-banner');
      if (banner) {
        banner.textContent =
          'Não foi possível iniciar o motor 3D (WebGL). Verifique se a aceleração gráfica está ativa no navegador.';
        banner.classList.remove('hidden');
      }
      console.error(err);
    }
  }

  window.addEventListener('DOMContentLoaded', bootstrap);
})(window.FutebolRunner);
