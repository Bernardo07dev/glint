import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lintLabHtml } from "../lint";

describe("lintLabHtml v2", () => {
  it("approves a valid manipulator archetype with range slider and SVG timeline", () => {
    const html = `<div class="g-root">
      <div class="g-controls">
        <div class="g-slider">
          <label for="rate">Taxa</label>
          <input id="rate" type="range" min="1" max="15" value="8" />
          <span class="g-num">8%</span>
        </div>
        <div class="g-chips">
          <button type="button" class="g-chip is-active">Mensal</button>
          <button type="button" class="g-chip">Anual</button>
        </div>
      </div>
      <div class="g-scene g-scene--grid">
        <svg viewBox="0 0 520 160" role="img" aria-label="Curva de juros">
          <line x1="40" y1="130" x2="480" y2="130" class="g-stroke-muted" stroke-width="1.5" marker-end="url(#g-arrow)" />
          <path d="M 40 120 Q 260 100 460 35" class="g-fill-none g-stroke-cobalt" stroke-width="2.5" />
          <text x="450" y="148" class="g-svg-sublabel">Tempo</text>
        </svg>
      </div>
      <div class="g-col">
        <div class="g-preview">
          <span class="g-token">Montante final:</span>
          <span class="g-token is-hl g-num">R$ 2.158</span>
        </div>
        <div class="g-status g-status--ok">Crescimento composto ativo sobre o saldo acumulado.</div>
      </div>
    </div>`;

    assert.deepEqual(lintLabHtml(html), []);
  });

  it("approves a valid anatomy archetype with SVG pins and toolbar", () => {
    const html = `<div class="g-root">
      <div class="g-split">
        <div class="g-scene">
          <svg viewBox="0 0 480 300" role="img" aria-label="Biomecânica da corrida">
            <line x1="240" y1="40" x2="240" y2="260" class="g-stroke-line" stroke-width="1" />
            <circle cx="240" cy="70" r="18" class="g-fill-sand g-stroke-ink" stroke-width="1.75" />
            <g class="g-hot g-pin-svg is-active" data-step="0" tabindex="0" role="button" aria-label="Postura da cabeça">
              <circle cx="240" cy="70" r="22" class="g-fill-none" pointer-events="all" />
              <circle cx="240" cy="70" r="13" class="g-pin-dot" />
              <text x="240" y="70" class="g-pin-label" text-anchor="middle" dy="0.35em">1</text>
            </g>
          </svg>
        </div>
        <div class="g-detail">
          <span class="g-detail-label">Ponto 1 de 4</span>
          <h3 class="g-subtitle">Olhar no horizonte</h3>
          <p class="g-text">Manter o queixo paralelo ao chão alinha a coluna cervical durante a passada.</p>
          <ul class="g-list">
            <li>Observe os ombros relaxados longe das orelhas.</li>
            <li>Erro comum: inclinar a cabeça para baixo ao cansar.</li>
          </ul>
        </div>
      </div>
      <div class="g-toolbar">
        <button type="button" class="g-btn" disabled>Voltar</button>
        <ol class="g-steps"><li class="g-step is-active">1</li><li class="g-step">2</li></ol>
        <button type="button" class="g-btn g-btn--primary">Avançar</button>
      </div>
    </div>`;

    assert.deepEqual(lintLabHtml(html), []);
  });

  it("approves valid inline style properties (transform, width, opacity, --*)", () => {
    const html = `<div class="g-root">
      <div class="g-progress"><span style="width: 60%; opacity: 0.9; --pct: 60%;"></span></div>
      <div class="g-dot" style="transform: translateX(40px);"></div>
    </div>`;

    assert.deepEqual(lintLabHtml(html), []);
  });

  it("rejects <style> blocks", () => {
    const html = `<div class="g-root"><style>.foo { padding: 8px; }</style><p class="g-text">Texto.</p></div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("<style>")));
  });

  it("rejects disallowed inline style properties", () => {
    const html = `<div class="g-root"><div class="g-panel" style="padding: 24px; background: red;">Texto.</div></div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("padding")));
    assert.ok(issues.some((i) => i.includes("background")));
  });

  it("rejects non-range <input> tags", () => {
    const html = `<div class="g-root"><input type="text" /><input /></div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes('type="range"')));
  });

  it("rejects small SVG viewBox (v1 regression: 320x240) and fixed width/height", () => {
    const html = `<div class="g-root">
      <div class="g-scene">
        <svg viewBox="0 0 320 240" width="320" height="240"></svg>
      </div>
    </div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("viewBox")));
    assert.ok(issues.some((i) => i.includes("width/height")));
  });

  it("rejects named colors in fill/stroke attributes", () => {
    const html = `<div class="g-root">
      <div class="g-scene">
        <svg viewBox="0 0 480 240">
          <rect x="20" y="20" width="80" height="40" fill="red" stroke="blue" />
        </svg>
      </div>
    </div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes('fill="red"')));
    assert.ok(issues.some((i) => i.includes('stroke="blue"')));
  });

  it("rejects rainbow rects and 3+ large saturated rects in SVG", () => {
    const html = `<div class="g-root">
      <div class="g-scene">
        <svg viewBox="0 0 480 280">
          <rect x="20" y="20" width="200" height="44" class="g-fill-cobalt" />
          <rect x="20" y="80" width="200" height="44" class="g-fill-coral" />
          <rect x="20" y="140" width="200" height="44" class="g-fill-butter" />
          <rect x="20" y="200" width="200" height="44" class="g-fill-pistachio" />
        </svg>
      </div>
    </div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("preenchimento saturado")));
    assert.ok(issues.some((i) => i.includes("arco-íris")));
  });

  it("rejects duplicate title, exclamation marks, and emojis in visible text", () => {
    const html = `<div class="g-root">
      <h2 class="g-title">Título duplicado</h2>
      <p class="g-text">Incrível! 🚀</p>
    </div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("título principal")));
    assert.ok(issues.some((i) => i.includes("exclamação")));
    assert.ok(issues.some((i) => i.includes("Emojis")));
  });

  it("ignores ! inside <script> (e.g. negation operator)", () => {
    const html = `<div class="g-root">
      <p class="g-text">Estado normal.</p>
      <script>const ok = !false; if (!ok) {}</script>
    </div>`;
    assert.deepEqual(lintLabHtml(html), []);
  });

  it("rejects more than 3 direct children in .g-root, more than 3 range sliders, and tall SVG viewBox (>320)", () => {
    const html = `<div class="g-root">
      <div class="g-controls">
        <div class="g-slider"><label>A</label><span class="g-num">1</span><input type="range" /></div>
        <div class="g-slider"><label>B</label><span class="g-num">2</span><input type="range" /></div>
        <div class="g-slider"><label>C</label><span class="g-num">3</span><input type="range" /></div>
        <div class="g-slider"><label>D</label><span class="g-num">4</span><input type="range" /></div>
      </div>
      <div class="g-scene"><svg viewBox="0 0 500 420"></svg></div>
      <div class="g-panel"><p class="g-text">Texto extra.</p></div>
      <div class="g-status">Status final.</div>
    </div>`;
    const issues = lintLabHtml(html);
    assert.ok(issues.some((i) => i.includes("4 sliders")));
    assert.ok(issues.some((i) => i.includes("4 blocos filhos diretos")));
    assert.ok(issues.some((i) => i.includes("altura 420")));
  });
});
