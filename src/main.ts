/// <reference types="vite/client" />
// ============================================================================
// Krunked & Fred — Application Composition Root
// ============================================================================

import { GameApp } from './app/GameApp';
import {
  renderCoopSkinPreview,
  renderJeffSkinPreview,
  renderManualDiagram,
  renderPolaroidPhoto,
  renderRopeSkinPreview,
} from './assets';
import { createAudioEngine } from './audio';
import { worldModule } from './data';
import { createGameRenderer } from './render';
import { injectImpulsePolish } from './ui/impulsePolish';
import { simModule } from './sim';

function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) {
    throw new Error('Impulse N-Fred: #app root container not found.');
  }

  const renderer = createGameRenderer(container);
  const audio = createAudioEngine();

  const app = new GameApp(container, {
    sim: simModule,
    world: worldModule,
    renderer,
    audio,
  });

  // Wire rich hand-pixeled Polaroid, Manual, and Skin/Rope previews into Meta UI screens
  app.setMetaArtProvider({
    getPhotoArt: (id) => renderPolaroidPhoto(id),
    getManualDiagram: (id) => renderManualDiagram(id),
    getCoopSkinPreview: (id, who) => renderCoopSkinPreview(who, id),
    getJeffSkinPreview: (id) => renderJeffSkinPreview(id),
    getRopeSkinPreview: (id) => renderRopeSkinPreview(id),
  });

  // Forward any loaded custom pack audio URLs into AudioEngine
  const packHost = renderer as { getPackManager?: () => { getCustomAudioUrls(): Record<string, string> } };
  if (packHost.getPackManager && audio.setCustomAudioPack) {
    const customAudio = packHost.getPackManager().getCustomAudioUrls();
    if (Object.keys(customAudio).length > 0) {
      audio.setCustomAudioPack(customAudio);
    }
  }

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      app.dispose();
    });
  }
}

bootstrap();
injectImpulsePolish();

document.addEventListener('gesturestart', (event) => event.preventDefault());
document.addEventListener(
  'touchmove',
  (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.kf-menu-list, .kf-meta-scroll, .kf-dev-drawer, .kf-title-card, input, textarea')) {
      return;
    }
    if (event.cancelable) event.preventDefault();
  },
  { passive: false },
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}
