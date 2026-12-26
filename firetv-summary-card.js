/* firetv-summary-card — bottoni della Fire TV nello stile di growbox-summary-card e print-view-card (senza build).
 * Chiusa: icona, titolo, badge di TV e chiavetta. Un tocco la apre e mostra i bottoni, ognuno lancia uno script.
 *
 *   type: custom:firetv-summary-card
 *   title: Fire TV                                  # facoltativo
 *   icon: mdi:television-play                       # facoltativo
 *   tv: media_player.tv                             # facoltativo: la TV
 *   player: media_player.fire_tv                    # la Fire TV (integrazione Android Debug Bridge)
 *   app: sensor.firetv_app                          # facoltativo: app aperta (attributi package e playing)
 *   expanded: true                                  # facoltativo: aperta all'avvio
 *   buttons:                                        # facoltativo: al posto di quelli predefiniti
 *     - { name: Netflix, icon: mdi:netflix, color: "229,57,53", script: script.firetv_netflix }
 *       # package: com.netflix.ninja = il bottone si accende quando l'app e' aperta
 *       # role: menu = con la TV spenta diventa «Accendi»; role: off = attenuato con la chiavetta spenta
 */
(() => {
  const TAG = 'firetv-summary-card';
  if (customElements.get(TAG)) return;
  const VERSION = '0.2.0';

  const BUTTONS = [
    { name: 'Menu', icon: 'mdi:home-variant', color: '56,189,248', script: 'script.firetv_menu', package: 'com.ilbagatta.menu.tv', role: 'menu' },
    { name: 'TiviMate', icon: 'mdi:television-guide', color: '129,140,248', script: 'script.firetv_tivimate', package: 'ar.tvplayer.tv' },
    { name: 'SmartTube', icon: 'mdi:youtube', color: '248,113,113', script: 'script.firetv_smarttube', package: 'org.smarttube.stable' },
    { name: 'Netflix', icon: 'mdi:netflix', color: '229,57,53', script: 'script.firetv_netflix', package: 'com.netflix.ninja' },
    { name: 'NordVPN', icon: 'mdi:shield-lock', color: '74,133,255', script: 'script.firetv_nordvpn', package: 'com.nordvpn.android' },
    { name: 'Spegni', icon: 'mdi:power', color: '148,163,184', script: 'script.firetv_spegni', role: 'off' },
  ];
  const DOWN = ['off', 'standby', 'unavailable', 'unknown'];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const CSS = `
    :host { display: block; }
    * { box-sizing: border-box; }
    ha-card { position: relative; overflow: hidden; color: var(--primary-text-color); --c: 56,189,248; }
    .glow { position: absolute; inset: 0; pointer-events: none; z-index: 0; opacity: 0; transition: opacity .6s ease;
            background: radial-gradient(ellipse 75% 85px at 50% 0%, rgba(var(--c),.24), rgba(var(--c),.09) 60%, rgba(var(--c),0) 100%); }
    ha-card.lit .glow { opacity: 1; }
    .head, .wrap { position: relative; z-index: 1; }
    .head { display: flex; align-items: center; gap: 12px; padding: 8px 14px 8px 16px; min-height: 52px; cursor: pointer; user-select: none;
            -webkit-tap-highlight-color: transparent; outline: none; border-radius: var(--ha-card-border-radius, 12px); }
    .head:focus-visible { box-shadow: inset 0 0 0 2px var(--primary-color); }
    .hicon { flex: none; display: inline-flex; color: var(--primary-text-color); --mdc-icon-size: 24px; transition: color .4s ease; }
    ha-card.lit .hicon { color: rgb(var(--c)); }
    .title { flex: 1 1 auto; min-width: 0; font-size: 1.1em; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .badges { display: flex; gap: 4px; flex: 0 1 auto; min-width: 0; }
    .badge span { overflow: hidden; text-overflow: ellipsis; max-width: 110px; }
    .badge { --tone: rgb(var(--c)); height: 26px; min-width: 26px; padding: 0 9px 0 6px; border-radius: 13px; display: flex; align-items: center;
             justify-content: center; gap: 4px; color: var(--tone); cursor: pointer; background: color-mix(in srgb, var(--tone) 14%, transparent);
             font-size: .8em; font-weight: 600; line-height: 1; white-space: nowrap; -webkit-tap-highlight-color: transparent; }
    .badge ha-icon { --mdc-icon-size: 16px; display: inline-flex; }
    .badge.off { --tone: var(--secondary-text-color); opacity: .6; background: color-mix(in srgb, var(--tone) 8%, transparent); }
    .chev { flex: none; width: 7px; height: 7px; margin: 0 6px 0 2px; opacity: .55; border-right: 2px solid var(--secondary-text-color);
            border-bottom: 2px solid var(--secondary-text-color); transform: rotate(-45deg); transition: transform .2s, opacity .2s; }
    ha-card.open .chev { transform: rotate(45deg); opacity: 1; }
    .wrap { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .25s ease; }
    ha-card.open .wrap { grid-template-rows: 1fr; }
    .inner { min-height: 0; overflow: hidden; }
    ha-card:not(.open) .inner { visibility: hidden; transition: visibility 0s .25s; }
    .acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 4px 16px 16px; }
    .act { font: inherit; color: inherit; text-align: left; display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 44px; padding: 6px 8px 6px 6px;
           border-radius: 12px; cursor: pointer; overflow: hidden; background: rgba(128,128,128,.10); border: 1.5px solid transparent;
           -webkit-tap-highlight-color: transparent; transition: border-color .3s ease, background-color .2s ease, transform .1s ease; user-select: none; }
    .act:hover { background-color: rgba(128,128,128,.16); border-color: rgba(var(--a), .35); }
    .act:active { transform: scale(.97); }
    .act:focus-visible, .badge:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
    .ic { width: 28px; height: 28px; border-radius: 50%; flex: none; display: flex; align-items: center; justify-content: center;
          background: rgba(var(--a), .22); color: rgb(var(--a)); --mdc-icon-size: 16px; transition: all .3s ease; }
    .n { min-width: 0; font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .act.dim, .act.missing { opacity: .5; }
    .act.on, .act.busy { border-color: rgba(var(--a), .7); background: radial-gradient(120% 90% at 50% 100%, rgba(var(--a), .32), rgba(var(--a), 0) 75%), rgba(var(--a), .08); }
    .act.on .ic, .act.busy .ic { background: rgb(var(--a)); color: #fff; }
    .act.busy .ic { animation: ft-pulse 1.2s ease-in-out infinite; }
    @keyframes ft-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(.86); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
  `;

  class FireTvSummaryCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._sent = {}; // bottoni appena premuti, finché HA non risponde
    }

    static getStubConfig(hass) {
      const player = Object.keys(hass?.states || {}).find((id) => id.startsWith('media_player.') && /fire_?tv/.test(id));
      return player ? { player } : {};
    }

    static getConfigForm() {
      const mp = { entity: { domain: 'media_player' } };
      const names = { title: 'Titolo', icon: 'Icona', tv: 'TV', player: 'Fire TV', app: "Sensore dell'app aperta", expanded: "Aperta all'avvio" };
      return {
        schema: [{ name: 'title', selector: { text: {} } }, { name: 'icon', selector: { icon: {} } }, { name: 'player', selector: mp },
          { name: 'tv', selector: mp }, { name: 'app', selector: { entity: { domain: 'sensor' } } }, { name: 'expanded', selector: { boolean: {} } }],
        computeLabel: (s) => names[s.name] || s.name,
      };
    }

    setConfig(config) {
      if (config?.buttons != null && !Array.isArray(config.buttons)) throw new Error("'buttons' deve essere una lista");
      this._config = { title: 'Fire TV', icon: 'mdi:television-play', ...config };
      this._buttons = config?.buttons || BUTTONS;
      this._open = !!this._config.expanded;
      this._build();
    }

    getCardSize() { return this._open ? 3 : 1; }
    getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }

    set hass(hass) { this._hass = hass; this._update(); }

    _build() {
      const c = this._config;
      const badge = (key, icon, label) => `<div class="badge" data-mi="${esc(c[key])}" data-k="${key}" role="button" tabindex="0"><ha-icon icon="${icon}"></ha-icon><span>${label}</span></div>`;
      this.shadowRoot.innerHTML = `<style>${CSS}</style>
        <ha-card><div class="glow"></div>
          <div class="head" role="button" tabindex="0">
            <span class="hicon"><ha-icon icon="${esc(c.icon)}"></ha-icon></span>
            <div class="title">${esc(c.title)}</div>
            <div class="badges">${c.tv ? badge('tv', 'mdi:television', 'TV') : ''}${badge('player', 'mdi:usb-flash-drive', 'Stick')}</div>
            <div class="chev"></div>
          </div>
          <div class="wrap"><div class="inner"><div class="acts">${this._buttons.map((b, i) =>
            `<button type="button" class="act" data-i="${i}" style="--a:${esc(b.color || '148,163,184')}"><span class="ic"><ha-icon icon="${esc(b.icon)}"></ha-icon></span><span class="n">${esc(b.name)}</span></button>`).join('')}</div></div></div>
        </ha-card>`;
      this._card = this.shadowRoot.querySelector('ha-card');
      this._head = this.shadowRoot.querySelector('.head');
      this._acts = [...this.shadowRoot.querySelectorAll('.act')];
      this._head.addEventListener('click', (e) => this._tapHead(e));
      this._head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._tapHead(e); } });
      this._acts.forEach((el, i) => el.addEventListener('click', () => this._press(i)));
      this._applyOpen();
      this._update();
    }

    _tapHead(e) {
      const mi = e.target.closest('[data-mi]');
      if (mi) return mi.dataset.mi && this._fire('hass-more-info', { entityId: mi.dataset.mi });
      this._open = !this._open;
      this._applyOpen();
    }

    _applyOpen() {
      this._card.classList.toggle('open', this._open);
      this._head.setAttribute('aria-expanded', String(this._open));
    }

    _up(id) { const s = this._hass.states[id]; return !!s && !DOWN.includes(s.state); }

    _update() {
      if (!this._hass || !this._card) return;
      // senza `tv` configurata conta solo la chiavetta
      const up = { tv: this._config.tv ? this._up(this._config.tv) : this._up(this._config.player), player: this._up(this._config.player) };
      // app aperta: nome nel badge, colore del suo bottone per alone, icona e badge
      const app = up.player ? this._hass.states[this._config.app] : null;
      const known = !!app && !['unknown', 'unavailable', 'Spenta', ''].includes(app.state);
      const pkg = known ? app.attributes.package : null;
      const cur = pkg ? this._buttons.find((b) => b.package === pkg) : null;
      this._card.classList.toggle('lit', up.tv && up.player);
      this._card.style.setProperty('--c', cur?.color || '56,189,248');
      const pb = this.shadowRoot.querySelector('.badge[data-k="player"]');
      pb.querySelector('span').textContent = known ? app.state : 'Stick';
      pb.dataset.mi = (known ? this._config.app : this._config.player) || '';
      pb.querySelector('ha-icon').setAttribute('icon', known ? (app.attributes.playing === true ? 'mdi:play' : cur?.icon || 'mdi:application') : 'mdi:usb-flash-drive');
      this.shadowRoot.querySelectorAll('.badge').forEach((b) => {
        const on = up[b.dataset.k];
        b.classList.toggle('off', !on);
        b.title = b.dataset.k === 'tv' ? `TV: ${on ? 'accesa' : 'spenta'}` : `Fire TV Stick: ${on ? (known ? app.state : 'accesa') : 'spenta'}`;
      });
      this._acts.forEach((el, i) => {
        const b = this._buttons[i], st = this._hass.states[b.script];
        const wake = b.role === 'menu' && !up.tv;
        el.classList.toggle('busy', !!this._sent[i] || st?.state === 'on');
        el.classList.toggle('on', !!cur && b === cur && up.tv);
        el.classList.toggle('missing', !st || st.state === 'unavailable');
        el.classList.toggle('dim', b.role === 'off' && !up.player);
        const icon = wake ? 'mdi:power' : b.icon, name = wake ? 'Accendi' : b.name;
        const ic = el.querySelector('ha-icon'), n = el.querySelector('.n');
        if (ic.getAttribute('icon') !== icon) ic.setAttribute('icon', icon);
        if (n.textContent !== name) n.textContent = name;
      });
    }

    async _press(i) {
      if (this._sent[i] || !this._hass) return;
      this._sent[i] = true;
      this._update();
      try {
        // turn_on non aspetta la fine dello script: il bottone resta acceso finché lo script è in corso
        await this._hass.callService('script', 'turn_on', { entity_id: this._buttons[i].script });
      } catch (err) {
        this._fire('hass-notification', { message: err?.message || 'Comando non riuscito' });
      } finally {
        delete this._sent[i];
        this._update();
      }
    }

    _fire(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }
  }

  customElements.define(TAG, FireTvSummaryCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: TAG, name: 'Fire TV', description: 'Bottoni della Fire TV e stato di TV e chiavetta', preview: false });
  console.info(`%c FIRETV-SUMMARY-CARD %c ${VERSION} `, 'color:#fff;background:#38bdf8;font-weight:600', 'color:#38bdf8;background:transparent');
})();
