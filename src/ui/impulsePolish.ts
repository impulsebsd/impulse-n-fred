export function injectImpulsePolish(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('impulse-polish')) return;
  const style = document.createElement('style');
  style.id = 'impulse-polish';
  style.textContent = `
.kf-ui-root, .kf-dev-drawer, .kf-touch-overlay, .kf-menu-item, .kf-footer, .kf-online-input, .kf-drawer-btn, .kf-touch-btn, .kf-panel, .kf-toast, .kf-emote-wheel, .kf-online-hud {
  font-family: Outfit, "Avenir Next", "Segoe UI", sans-serif;
}
.kf-ui-root.screen-title {
  background:
    radial-gradient(ellipse at 50% 0%, rgba(244, 183, 198, 0.22), transparent 46%),
    linear-gradient(180deg, rgba(7, 20, 15, 0.28), rgba(7, 20, 15, 0.05) 42%, rgba(7, 20, 15, 0.55));
  padding: max(12px, env(safe-area-inset-top)) 14px max(12px, env(safe-area-inset-bottom));
}
.kf-ui-root.screen-modal {
  background: rgba(7, 20, 15, 0.46);
  padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom));
}
.kf-logo {
  font-family: Syne, Outfit, sans-serif;
  font-size: clamp(28px, 7.2vw, 64px);
  letter-spacing: 0.06em;
  text-shadow: none;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 8px;
  max-width: 100%;
  animation: kf-logo-bob 4.8s ease-in-out infinite;
}
.kf-logo-k, .kf-logo-f { white-space: nowrap; }
.kf-logo-k {
  background: linear-gradient(180deg, #fff6ea, #f4b7c6 42%, #e07a98);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 8px 16px rgba(224, 122, 152, 0.35));
}
.kf-logo-f {
  background: linear-gradient(180deg, #e7fff3, #5eaf62 40%, #146046);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 8px 16px rgba(31, 154, 104, 0.35));
}
.kf-logo-link {
  width: clamp(28px, 6vw, 54px);
  height: 10px;
  border-radius: 999px;
  background:
    radial-gradient(circle at 20% 50%, #f0b45a 0 3px, transparent 4px),
    radial-gradient(circle at 50% 50%, #f4b7c6 0 3px, transparent 4px),
    radial-gradient(circle at 80% 50%, #9dffc3 0 3px, transparent 4px),
    linear-gradient(90deg, #2f7a45, #e8c97a);
}
.kf-mandala {
  width: clamp(28px, 6vw, 46px);
  height: clamp(28px, 6vw, 46px);
  border-radius: 50%;
  border: 1.5px solid rgba(232, 201, 122, 0.8);
  box-shadow:
    inset 0 0 0 6px rgba(244, 183, 198, 0.35),
    inset 0 0 0 12px rgba(31, 154, 104, 0.35);
  animation: impulse-spin 28s linear infinite;
}
@keyframes impulse-spin { to { transform: rotate(360deg); } }
.kf-subtitle {
  font-family: Outfit, sans-serif;
  letter-spacing: 0.18em;
  color: #f7f1e6;
  text-shadow: 0 2px 12px rgba(7, 20, 15, 0.45);
}
.kf-title-card, .kf-panel, .kf-dev-drawer {
  border-radius: 22px;
  border: 1px solid rgba(232, 201, 122, 0.38);
  background: rgba(12, 36, 24, 0.78);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(16px);
}
.kf-panel-title, .kf-logo { font-family: Syne, Outfit, sans-serif; }
.kf-menu-item {
  min-height: 48px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(16, 36, 26, 0.72);
  box-shadow: none;
  transition: transform 160ms ease, background 160ms ease, border-color 160ms ease;
}
.kf-menu-item:active, .kf-menu-item.is-selected {
  transform: translateX(4px);
  background: linear-gradient(90deg, rgba(31, 154, 104, 0.95), rgba(94, 175, 98, 0.9));
  border-color: rgba(247, 241, 230, 0.8);
  color: #07140f;
}
.kf-menu-item.variant-primary {
  background: linear-gradient(90deg, #f0b45a, #f4b7c6);
  color: #10241a;
  border-color: transparent;
}
.kf-menu-item.variant-primary.is-selected, .kf-menu-item.variant-primary:active {
  color: #10241a;
  filter: brightness(1.05);
}
.kf-item-sub, .kf-footer, .kf-panel-note { color: #e7fff3; }
.kf-footer, .kf-stat-box, .kf-badge, .kf-skin-card, .kf-toast {
  border-radius: 14px;
}
.kf-menu-list, .kf-meta-scroll, .kf-title-card, .kf-dev-drawer {
  touch-action: pan-y;
  -webkit-overflow-scrolling: touch;
}
.kf-toast-stack {
  top: calc(env(safe-area-inset-top) + 62px);
  bottom: auto;
  left: 50%;
  right: auto;
  transform: translateX(-50%);
  z-index: 34;
  max-width: min(320px, calc(100vw - 24px));
}
.kf-toast {
  border-radius: 16px;
  background: rgba(12, 36, 24, 0.92);
  border: 1px solid rgba(232, 201, 122, 0.65);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
  font-family: Outfit, sans-serif;
}
@media (orientation: portrait) {
  .kf-touch-top-bar {
    top: max(6px, env(safe-area-inset-top));
    bottom: auto;
    left: max(8px, env(safe-area-inset-left));
    right: max(8px, env(safe-area-inset-right));
    z-index: 26;
  }
  .kf-coach {
    top: calc(env(safe-area-inset-top) + 58px);
  }
  .kf-toast-stack {
    top: calc(env(safe-area-inset-top) + 62px);
  }
}
.kf-coach {
  position: absolute;
  z-index: 36;
  left: 50%;
  top: max(64px, calc(env(safe-area-inset-top) + 58px));
  transform: translateX(-50%);
  width: min(440px, calc(100% - 24px));
  pointer-events: none;
}
.kf-coach.is-hidden { display: none; }
.kf-coach-card {
  pointer-events: auto;
  border-radius: 20px;
  padding: 16px 16px 14px;
  background: rgba(12, 36, 24, 0.92);
  border: 1px solid rgba(232, 201, 122, 0.5);
  color: #f7f1e6;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.35);
}
.kf-coach-kicker { letter-spacing: 0.2em; font-size: 11px; color: #e8c97a; }
.kf-coach-title { font-family: Syne, Outfit, sans-serif; font-size: 22px; margin: 4px 0 8px; }
.kf-coach-list { margin: 0 0 12px; padding-left: 18px; font-size: 14px; line-height: 1.45; }
.kf-coach-go {
  width: 100%;
  min-height: 48px;
  border: 0;
  border-radius: 14px;
  background: linear-gradient(90deg, #f0b45a, #f4b7c6);
  color: #10241a;
  font-family: Outfit, sans-serif;
  font-weight: 700;
  font-size: 16px;
}
@media (max-width: 520px), (max-height: 700px) {
  .kf-ui-root.screen-title { justify-content: flex-start; gap: 8px; }
  .kf-title-header { width: 100%; padding: 0 8px; }
  .kf-logo { font-size: 20px; gap: 5px; letter-spacing: 0.02em; }
  .kf-mandala { display: none; }
  .kf-logo-link { width: 20px; }
  .kf-title-card, .kf-panel {
    width: min(560px, 100%);
    max-height: calc(100dvh - 132px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
    overflow: auto;
  }
  .kf-menu-list { max-height: none; }
  .kf-subtitle { letter-spacing: 0.08em; font-size: 11px; }
}
@media (orientation: landscape) and (max-height: 520px) {
  .kf-touch-top-bar {
    top: max(4px, env(safe-area-inset-top));
    bottom: auto;
  }
  .kf-touch-cluster-left { opacity: 0.78; }
  .kf-touch-action-btn.kf-touch-action-jump {
    opacity: 1;
    background: linear-gradient(180deg, #ffe0a3, #f4b7c6);
    color: #1a1208;
    border: 2px solid #fff8ee;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
    box-shadow: 0 0 0 1px rgba(16, 36, 26, 0.55), 0 4px 12px rgba(0, 0, 0, 0.28);
  }
  .kf-logo { font-size: 28px; }
  .kf-mandala { display: none; }
  .kf-coach { top: 8px; }
}
`;
  document.head.appendChild(style);
}
