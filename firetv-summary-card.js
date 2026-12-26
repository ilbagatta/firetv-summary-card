/* firetv-summary-card — bottoni della Fire TV nello stile di growbox-summary-card e print-view-card (senza build).
 * Chiusa: icona, titolo, badge della TV e dell'app aperta. Un tocco la apre e mostra i bottoni delle app.
 *
 *   type: custom:firetv-summary-card
 *   player: media_player.fire_tv                    # la Fire TV (integrazione Android Debug Bridge)
 *   tv: media_player.tv                             # facoltativo: la TV
 *   tv_on: script.accendi_tv                        # facoltativo: script che accende la TV (senza, media_player.turn_on)
 *   app: sensor.firetv_app                          # facoltativo: app aperta (attributi package e playing); senza, la chiede la card
 *   title: Fire TV                                  # facoltativo
 *   icon: mdi:television-play                       # facoltativo
 *   expanded: true                                  # facoltativo: aperta all'avvio
 *   buttons:                                        # facoltativo: le app da mostrare
 *     - package: com.netflix.ninja                  # nome, icona e colore arrivano da APPS, se l'app e' in elenco
 *     - { name: Altra, package: com.esempio.app, icon: mdi:star, color: [255, 160, 0], script: script.mio }
 *     - role: menu                                  # Home della Fire TV; con la TV spenta diventa «Accendi»
 *     - role: "off"                                 # spegne la chiavetta
 *
 * Tutto si configura dall'editor visuale. Un bottone lancia il suo `script`; senza, usa lo script predefinito
 * (script.firetv_netflix, script.firetv_menu...) se esiste, altrimenti apre l'app via androidtv.adb_command.
 */
(() => {
  const TAG = 'firetv-summary-card';
  if (customElements.get(TAG)) return;
  const VERSION = '0.5.0';

  // app conosciute: pacchetto → nome, icona, colore e, per alcune, script usato se esiste
  const APPS = {
    'com.apple.atve.amazon.appletv': { name: 'Apple TV', icon: 'mdi:apple', color: '203,213,225' },
    'com.disney.disneyplus': { name: 'Disney+', icon: 'mdi:castle', color: '96,125,255' },
    'com.esaba.downloader': { name: 'Downloader', icon: 'mdi:download', color: '251,146,60' },
    'org.jellyfin.androidtv': { name: 'Jellyfin', icon: 'mdi:jellyfish', color: '170,92,195' },
    'org.xbmc.kodi': { name: 'Kodi', icon: 'mdi:kodi', color: '23,178,231' },
    'it.mediaset.infinitytv1': { name: 'Mediaset Infinity', icon: 'mdi:infinity', color: '99,132,255' },
    'com.netflix.ninja': { name: 'Netflix', icon: 'mdi:netflix', color: '229,57,53', script: 'script.firetv_netflix' },
    'com.nordvpn.android': { name: 'NordVPN', icon: 'mdi:shield-lock', color: '74,133,255', script: 'script.firetv_nordvpn' },
    'com.plexapp.android': { name: 'Plex', icon: 'mdi:plex', color: '229,160,13' },
    'com.amazon.firebat': { name: 'Prime Video', icon: 'mdi:movie-open', color: '0,168,225' },
    'ch.protonvpn.android': { name: 'Proton VPN', icon: 'mdi:shield-lock-outline', color: '139,92,246' },
    'org.smarttube.stable': { name: 'SmartTube', icon: 'mdi:youtube', color: '248,113,113', script: 'script.firetv_smarttube' },
    'com.spotify.tv.android': { name: 'Spotify', icon: 'mdi:spotify', color: '30,215,96' },
    'ar.tvplayer.tv': { name: 'TiviMate', icon: 'mdi:television-guide', color: '129,140,248', script: 'script.firetv_tivimate' },
    'tv.twitch.android.viewer': { name: 'Twitch', icon: 'mdi:twitch', color: '169,112,255' },
    'org.videolan.vlc': { name: 'VLC', icon: 'mdi:vlc', color: '255,136,0' },
    'com.amazon.firetv.youtube': { name: 'YouTube', icon: 'mdi:youtube', color: '255,61,61' },
    // own: compaiono nell'elenco dell'editor solo se installate
    'com.ilbagatta.printview.tv': { name: '3D Print View', icon: 'mdi:printer-3d', color: '124,92,255', own: true },
    'com.ilbagatta.monitor.tv': { name: 'Monitor Casa', icon: 'mdi:monitor-dashboard', color: '45,212,191', own: true },
  };
  const ROLES = {
    menu: { name: 'Menu', icon: 'mdi:home-variant', color: '56,189,248', script: 'script.firetv_menu' },
    off: { name: 'Spegni', icon: 'mdi:power', color: '148,163,184', script: 'script.firetv_spegni' },
  };
  const LAUNCHER = 'com.amazon.tv.launcher';
  const DEFAULTS = [
    { name: 'Menu', role: 'menu' },
    { name: 'TiviMate', package: 'ar.tvplayer.tv' },
    { name: 'SmartTube', package: 'org.smarttube.stable' },
    { name: 'Netflix', package: 'com.netflix.ninja' },
    { name: 'NordVPN', package: 'com.nordvpn.android' },
    { name: 'Spegni', role: 'off' },
  ];
  // YAML 1.1 legge `role: off` come false
  const roleOf = (b) => (b.role === false ? 'off' : ROLES[b.role] ? b.role : null);
  const known = (b) => ROLES[roleOf(b)] || APPS[b.package] || {};
  const rgb = (c) => {
    const v = Array.isArray(c) ? c : String(c ?? '').split(',');
    return v.length === 3 && v.every((n) => String(n).trim() !== '' && Number(n) >= 0 && Number(n) <= 255) ? v.map(Number).join(',') : null;
  };
  // bottone completo: quello che manca arriva dall'app conosciuta
  const resolve = (b) => {
    const k = known(b);
    return { role: roleOf(b), package: b.package || null, name: b.name || k.name || b.package || '?', icon: b.icon || k.icon || 'mdi:application',
      color: rgb(b.color) || k.color || '148,163,184', script: b.script || null, auto: k.script || null };
  };
  // app in primo piano e stato della riproduzione (3 = in corso): risponde FTV|pacchetto|stato
  const PROBE = 'A=$(dumpsys window 2>/dev/null | grep mFocusedApp | head -n 1); A=${A%%/*}; A=${A##* }; '
    + 'P=$(dumpsys media_session 2>/dev/null | grep -A 14 "package=$A" | grep -o "PlaybackState {state=[0-9]*" | head -n 1); echo "FTV|$A|${P##*=}"';
  // app installate che si aprono dalla TV: risponde APPS|pacchetto,pacchetto,...
  const LIST = 'echo "APPS|$(cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER '
    + '| grep / | sed "s/^ *//; s/\\/.*//" | sort -u | tr "\\n" ",")"';
  const PROBE_MS = 10000;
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
      this._seen = null; // ultima app letta dalla card: { pkg, playing }
      this._fails = 0;
      this._onVisible = () => this._probe();
    }

    static async getConfigElement() {
      // ha-form si carica solo con l'editor di una card di HA
      if (!customElements.get('ha-form')) {
        const helpers = await window.loadCardHelpers?.();
        const el = await helpers?.createCardElement({ type: 'entities', entities: [] });
        await el?.constructor.getConfigElement?.();
      }
      return document.createElement(`${TAG}-editor`);
    }

    static getStubConfig(hass) {
      const player = Object.keys(hass?.states || {}).find((id) => id.startsWith('media_player.') && /fire_?tv/.test(id));
      return player ? { player } : {};
    }

    setConfig(config) {
      if (config?.buttons != null && !Array.isArray(config.buttons)) throw new Error("'buttons' deve essere una lista");
      this._config = { title: 'Fire TV', icon: 'mdi:television-play', ...config };
      this._buttons = (config?.buttons || DEFAULTS).map((b) => resolve(b || {}));
      this._open = !!this._config.expanded;
      this._build();
    }

    getCardSize() { return this._open ? 1 + Math.ceil(this._buttons.length / 3) : 1; }
    getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }

    set hass(hass) {
      const first = !this._hass;
      this._hass = hass;
      this._update();
      if (first) this._probe();
    }

    connectedCallback() {
      clearInterval(this._timer);
      this._timer = setInterval(() => this._probe(), PROBE_MS);
      document.addEventListener('visibilitychange', this._onVisible);
      this._probe();
    }

    disconnectedCallback() {
      clearInterval(this._timer);
      clearTimeout(this._soon);
      document.removeEventListener('visibilitychange', this._onVisible);
    }

    // chiede l'app aperta alla Fire TV, solo se nessun altro la riporta e la pagina è visibile
    async _probe() {
      const id = this._config?.player;
      if (!this._hass || !id || !this.isConnected || document.hidden || this._asking || this._fails >= 3) return;
      if (this._hass.states[this._config.app] || this._hass.states[id]?.attributes.app_id || !this._up(id)) return;
      if (this._hass.services && !this._hass.services.androidtv?.adb_command) return;
      this._asking = true;
      try {
        await this._hass.callService('androidtv', 'adb_command', { entity_id: id, command: PROBE }, undefined, false);
        this._fails = 0;
      } catch (err) {
        this._fails += 1; // dopo tre errori di fila smette, fino al prossimo caricamento
      } finally {
        this._asking = false;
      }
    }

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
            `<button type="button" class="act" data-i="${i}" style="--a:${b.color}" title="${esc(b.name)}"><span class="ic"><ha-icon icon="${esc(b.icon)}"></ha-icon></span><span class="n">${esc(b.name)}</span></button>`).join('')}</div></div></div>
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

    // script da lanciare: quello indicato, o quello predefinito se esiste
    _script(b) { return b.script || (b.auto && this._hass.states[b.auto] ? b.auto : null); }

    // app aperta: dal sensore `app` o, se manca, dall'integrazione quando la riporta
    _app() {
      const s = this._config.app ? this._hass.states[this._config.app] : null;
      const p = this._hass.states[this._config.player];
      const pkg = s ? s.attributes.package : p?.attributes.app_id;
      if (!pkg && !s && this._seen) return { ...this._seen, name: APPS[this._seen.pkg]?.name || (this._seen.pkg === LAUNCHER ? 'Home' : this._seen.pkg) };
      if (!pkg) return null;
      const label = s ? s.state : p.attributes.app_name;
      return { pkg, name: (label && label !== pkg ? label : APPS[pkg]?.name) || pkg, playing: s ? s.attributes.playing === true : p.state === 'playing' };
    }

    _update() {
      if (!this._hass || !this._card) return;
      // senza `tv` configurata conta solo la chiavetta
      const up = { tv: this._config.tv ? this._up(this._config.tv) : this._up(this._config.player), player: this._up(this._config.player) };
      // app aperta: nome nel badge, colore del suo bottone per alone, icona e badge
      // la risposta arriva nello stato della Fire TV; quelle di altri comandi si ignorano
      const m = /^\s*FTV\|(\w+(?:\.\w+)+)\|(\d*)\s*$/.exec(this._hass.states[this._config.player]?.attributes.adb_response || '');
      if (!up.player) this._seen = null;
      else if (m) this._seen = { pkg: m[1], playing: m[2] === '3' };
      const app = up.player ? this._app() : null;
      const cur = app ? this._buttons.find((b) => (b.package || (b.role === 'menu' ? (this._script(b) ? 'com.ilbagatta.menu.tv' : LAUNCHER) : null)) === app.pkg) : null;
      this._card.classList.toggle('lit', up.tv && up.player);
      this._card.style.setProperty('--c', cur?.color || '56,189,248');
      const pb = this.shadowRoot.querySelector('.badge[data-k="player"]');
      pb.querySelector('span').textContent = app ? app.name : 'Stick';
      pb.dataset.mi = (app && this._config.app) || this._config.player || '';
      pb.querySelector('ha-icon').setAttribute('icon', app ? (app.playing ? 'mdi:play' : cur?.icon || 'mdi:application') : 'mdi:usb-flash-drive');
      this.shadowRoot.querySelectorAll('.badge').forEach((b) => {
        const on = up[b.dataset.k];
        b.classList.toggle('off', !on);
        b.title = b.dataset.k === 'tv' ? `TV: ${on ? 'accesa' : 'spenta'}` : `Fire TV Stick: ${on ? (app ? app.name : 'accesa') : 'spenta'}`;
      });
      this._acts.forEach((el, i) => {
        const b = this._buttons[i], script = this._script(b), st = script ? this._hass.states[script] : null;
        const wake = b.role === 'menu' && !up.tv;
        el.classList.toggle('busy', !!this._sent[i] || st?.state === 'on');
        el.classList.toggle('on', !!cur && b === cur && up.tv);
        el.classList.toggle('missing', script ? !st || st.state === 'unavailable' : !this._config.player || !(b.role || b.package));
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
      const b = this._buttons[i], script = this._script(b);
      try {
        // turn_on non aspetta la fine dello script: il bottone resta acceso finché lo script è in corso
        if (script) await this._hass.callService('script', 'turn_on', { entity_id: script });
        else await this._adb(b);
      } catch (err) {
        this._fire('hass-notification', { message: err?.message || 'Comando non riuscito' });
      } finally {
        delete this._sent[i];
        this._update();
        clearTimeout(this._soon);
        this._soon = setTimeout(() => this._probe(), 3000); // l'app è cambiata: non aspettare il prossimo giro
      }
    }

    // senza script: comandi diretti alla chiavetta
    async _adb(b) {
      const { player, tv, tv_on: tvOn } = this._config;
      let command;
      if (b.role === 'off') command = 'input keyevent 223'; // SLEEP
      else if (b.role === 'menu') command = 'input keyevent 224; sleep 1; input keyevent 3'; // WAKEUP, HOME
      else if (/^[A-Za-z][\w]*(\.[\w]+)+$/.test(b.package || '')) command = `input keyevent 224; sleep 1; monkey -p ${b.package} -c android.intent.category.LEANBACK_LAUNCHER --pct-syskeys 0 1`;
      if (!player) throw new Error('Manca la Fire TV (player) nella configurazione della card');
      if (!command) throw new Error(`Pacchetto non valido: ${b.package || 'mancante'}`);
      if (b.role !== 'off' && tv && !this._up(tv)) {
        // se la TV non si accende la Fire TV va comandata lo stesso
        const on = tvOn ? this._hass.callService('script', 'turn_on', { entity_id: tvOn }) : this._hass.callService('media_player', 'turn_on', { entity_id: tv });
        await Promise.resolve(on).catch((err) => this._fire('hass-notification', { message: `TV non accesa: ${err?.message || 'errore'}` }));
      }
      await this._hass.callService('androidtv', 'adb_command', { entity_id: player, command });
    }

    _fire(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }
  }

  // editor visuale: il modulo di HA, con l'elenco delle app da aggiungere, modificare, togliere e trascinare
  const LABELS = { title: 'Titolo', icon: 'Icona', player: 'Fire TV (integrazione Android Debug Bridge)', tv: 'TV', tv_on: 'Script che accende la TV',
    app: "Sensore dell'app aperta", expanded: "Aperta all'avvio", buttons: 'App da mostrare' };
  const entity = (domain) => ({ entity: { domain } });
  // elenco delle app: prima quelle installate, poi le altre conosciute
  const appOptions = (installed) => {
    const opt = (value, note = '') => ({ value, label: (APPS[value]?.name || value) + note });
    const byName = (a, b) => Number(!APPS[a.value]) - Number(!APPS[b.value]) || a.label.localeCompare(b.label);
    const others = Object.keys(APPS).filter((p) => !APPS[p].own && !installed?.includes(p));
    return [...(installed || []).map((p) => opt(p)).sort(byName), ...others.map((p) => opt(p, installed ? ' (non installata)' : '')).sort(byName)];
  };
  const schema = (installed) => [
    { name: 'player', required: true, selector: entity('media_player') },
    { name: 'tv', selector: entity('media_player') },
    { name: 'tv_on', selector: entity('script') },
    { name: 'app', selector: entity('sensor') },
    { name: 'title', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
    { name: 'expanded', selector: { boolean: {} } },
    { name: 'buttons', selector: { object: { multiple: true, label_field: 'name', description_field: 'package', fields: {
      package: { label: 'App', description: "Scegli dall'elenco o scrivi il nome del pacchetto", selector: { select: { mode: 'dropdown', custom_value: true,
        options: appOptions(installed) } } },
      role: { label: 'Funzione speciale', description: "Al posto dell'app", selector: { select: { mode: 'dropdown',
        options: [{ value: 'menu', label: 'Menu (Home) / Accendi' }, { value: 'off', label: 'Spegni la Fire TV' }] } } },
      name: { label: 'Nome', description: 'Vuoto = nome dell\'app', selector: { text: {} } },
      icon: { label: 'Icona', selector: { icon: {} } },
      color: { label: 'Colore', selector: { color_rgb: {} } },
      script: { label: 'Script', description: "Facoltativo: lanciato al posto dell'apertura diretta", selector: entity('script') },
    } } } },
  ];

  class FireTvSummaryCardEditor extends HTMLElement {
    setConfig(config) { this._config = config || {}; this._render(); }
    set hass(hass) { this._hass = hass; this._render(); }

    _render() {
      if (!this._hass || !this._config) return;
      if (!this._form) {
        this._form = document.createElement('ha-form');
        this._form.schema = schema(null);
        this._form.computeLabel = (s) => LABELS[s.name] || s.name;
        this._form.addEventListener('value-changed', (e) => { e.stopPropagation(); this._changed(e.detail.value); });
        this.append(this._form);
      }
      this._form.hass = this._hass;
      this._list();
      // senza `buttons` l'elenco mostra i predefiniti, pronti da modificare
      const list = (this._config.buttons || DEFAULTS).map((b) => {
        const role = roleOf(b || {}), c = rgb(b?.color), out = { ...b, name: resolve(b || {}).name };
        if (role) out.role = role; else delete out.role;
        if (c) out.color = c.split(',').map(Number); else delete out.color;
        return out;
      });
      this._form.data = { ...this._config, buttons: list };
    }

    // chiede alla Fire TV le app installate; la risposta arriva nel suo stato
    _list() {
      const id = this._config.player, st = this._hass.states[id];
      if (id !== this._listOf) { this._listOf = id; this._tries = 0; this._asked = 0; this._installed = null; this._form.schema = schema(null); }
      if (this._installed || !st) return;
      const m = /^\s*APPS\|([\w.,]+)\s*$/.exec(st.attributes?.adb_response || '');
      if (m) {
        this._installed = m[1].split(',').filter((p) => p.includes('.'));
        this._form.schema = schema(this._installed);
      } else if (st.state !== 'unavailable' && this._tries < 3 && Date.now() - this._asked > 4000) {
        this._tries += 1;
        this._asked = Date.now();
        // senza risposta l'elenco resta quello delle app conosciute
        Promise.resolve(this._hass.callService?.('androidtv', 'adb_command', { entity_id: id, command: LIST }, undefined, false)).catch(() => {});
      }
    }

    _changed(value) {
      const config = { ...value };
      const list = (value.buttons || []).map((b) => {
        const out = Object.fromEntries(Object.entries(b || {}).filter(([, v]) => v !== '' && v != null));
        if (!out.name || out.name === '?') { const n = known(out).name; if (n) out.name = n; else delete out.name; }
        return out;
      });
      // finché l'elenco è quello predefinito non si scrive nella configurazione
      if (!this._config.buttons && JSON.stringify(list) === JSON.stringify(DEFAULTS)) delete config.buttons;
      else config.buttons = list;
      for (const k of ['tv', 'tv_on', 'app', 'title', 'icon']) if (config[k] === '' || config[k] == null) delete config[k];
      this._config = config;
      this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
    }
  }

  customElements.define(TAG, FireTvSummaryCard);
  customElements.define(`${TAG}-editor`, FireTvSummaryCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: TAG, name: 'Fire TV', description: 'Bottoni delle app della Fire TV, stato della TV e app aperta', preview: false });
  console.info(`%c FIRETV-SUMMARY-CARD %c ${VERSION} `, 'color:#fff;background:#38bdf8;font-weight:600', 'color:#38bdf8;background:transparent');
})();
