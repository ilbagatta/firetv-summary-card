# Fire TV Summary Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![Release](https://img.shields.io/github/v/release/ilbagatta/firetv-summary-card)](https://github.com/ilbagatta/firetv-summary-card/releases)
[![License](https://img.shields.io/github/license/ilbagatta/firetv-summary-card)](LICENSE)

Card per Home Assistant che comanda una Fire TV: apre le app, mostra quella in primo piano e accende o spegne.

> **English:** a Home Assistant card to control a Fire TV: launch apps, see the one in the foreground, turn things on and off.
> It needs the [Android Debug Bridge](https://www.home-assistant.io/integrations/androidtv/) integration. Install it from HACS
> as a custom repository (type **Dashboard**), add the card, pick your Fire TV and choose the apps in the visual editor.
> The card and its editor are in Italian only, for now.

<img src="https://raw.githubusercontent.com/ilbagatta/firetv-summary-card/main/images/card.png" width="420" alt="La card chiusa con Netflix aperto, aperta con Spotify in riproduzione, e con TV e Fire TV spente">

- Chiusa mostra lo stato della TV e l'app aperta; un tocco sulla testata fa comparire i bottoni.
- Alone, icona e badge prendono il colore dell'app in primo piano, e il suo bottone resta acceso.
- Le app si scelgono dall'editor visuale, senza scrivere script.
- Un tocco su un badge apre i dettagli dell'entità.

## Prima di iniziare

1. **Attiva il debug ADB sulla Fire TV:** Impostazioni → La mia Fire TV → Opzioni sviluppatore → Debug ADB.
   Se le Opzioni sviluppatore non ci sono, vai in *Informazioni* e premi 7 volte sul nome del dispositivo.
2. **Aggiungi l'integrazione** [Android Debug Bridge](https://www.home-assistant.io/integrations/androidtv/) in Home Assistant,
   con l'indirizzo IP della Fire TV e la porta 5555.
3. **Accetta la richiesta sulla TV**, spuntando *Consenti sempre*.

Conviene riservare alla Fire TV un IP fisso nel router. Serve Home Assistant 2025.6 o successivo.

## Installazione

### HACS

[![Apri la repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ilbagatta&repository=firetv-summary-card&category=plugin)

Il pulsante apre HACS sulla tua istanza di Home Assistant e aggiunge la repository; poi premi **Scarica** e ricarica il browser.

In alternativa, a mano:
1. HACS → menu ⋮ → *Repository personalizzati* → `https://github.com/ilbagatta/firetv-summary-card`, tipo **Dashboard**.
2. Installa *Fire TV Summary Card* e ricarica il browser.

### Manuale

Copia `firetv-summary-card.js` in `/config/www/` e aggiungi la risorsa `/local/firetv-summary-card.js` (tipo *JavaScript module*).

## Configurazione

Aggiungi la card **Fire TV** alla dashboard, scegli la tua Fire TV e, in *App da mostrare*, aggiungi, modifica, togli o trascina le app.
L'elenco da cui scegliere si riempie con le app installate sulla tua Fire TV.
In YAML basta:

```yaml
type: custom:firetv-summary-card
player: media_player.fire_tv
```

### Opzioni

| Opzione | Descrizione |
|---|---|
| `player` | La Fire TV (integrazione Android Debug Bridge). **Necessaria.** |
| `tv` | La TV a cui è collegata. Se è spenta, aprire un'app la accende. |
| `tv_on` | Script che accende la TV. Senza, si usa `media_player.turn_on` su `tv`. |
| `app` | Sensore dell'app aperta, facoltativo ([vedi sotto](#app-aperta)). |
| `title`, `icon` | Titolo e icona della testata. |
| `expanded` | `true` = card già aperta all'avvio. |
| `buttons` | Le app da mostrare, nell'ordine voluto. Senza, sono Menu, TiviMate, SmartTube, Netflix, NordVPN e Spegni. |

Ogni voce di `buttons` ha una `package` (l'app) oppure un `role` (`menu` o `off`), più `name`, `icon`, `color` e `script` facoltativi:

```yaml
type: custom:firetv-summary-card
player: media_player.fire_tv
tv: media_player.tv
buttons:
  - role: menu                      # Home della Fire TV; «Accendi» quando la TV è spenta
  - package: com.netflix.ninja      # app conosciuta: nome, icona e colore automatici
  - package: com.esempio.app        # altra app
    name: La mia app
    icon: mdi:star
    color: [255, 160, 0]
    script: script.la_mia_app       # lanciato al posto dell'apertura diretta
  - role: "off"                     # mette in standby la Fire TV
```

### App conosciute

Queste hanno già nome, icona e colore; per le altre app installate li scegli tu.

| App | Pacchetto |
|---|---|
| Apple TV | `com.apple.atve.amazon.appletv` |
| Disney+ | `com.disney.disneyplus` |
| Downloader | `com.esaba.downloader` |
| Jellyfin | `org.jellyfin.androidtv` |
| Kodi | `org.xbmc.kodi` |
| Mediaset Infinity | `it.mediaset.infinitytv1` |
| Netflix | `com.netflix.ninja` |
| NordVPN | `com.nordvpn.android` |
| Plex | `com.plexapp.android` |
| Prime Video | `com.amazon.firebat` |
| Proton VPN | `ch.protonvpn.android` |
| SmartTube | `org.smarttube.stable` |
| Spotify | `com.spotify.tv.android` |
| TiviMate | `ar.tvplayer.tv` |
| Twitch | `tv.twitch.android.viewer` |
| VLC | `org.videolan.vlc` |
| YouTube | `com.amazon.firetv.youtube` |

### Trovare il nome di un'altra app

Di solito non serve, perché le app installate sono già nell'elenco dell'editor. Se ne manca una, apri l'app sulla Fire TV. Poi, in Home Assistant, vai in *Strumenti per sviluppatori → Azioni* ed esegui:

```yaml
action: androidtv.adb_command
target:
  entity_id: media_player.fire_tv
data:
  command: dumpsys window | grep mFocusedApp
```

Nell'attributo `adb_response` dell'entità, il nome del pacchetto è la parte prima della barra: in `com.netflix.ninja/.MainActivity` è `com.netflix.ninja`.

### Script predefiniti

Se nel tuo Home Assistant esistono, `script.firetv_menu`, `firetv_tivimate`, `firetv_smarttube`, `firetv_netflix`, `firetv_nordvpn`
e `firetv_spegni` vengono usati per i bottoni corrispondenti. In quel caso anche l'accensione della TV spetta allo script.

## App aperta

Non c'è nulla da configurare. La card usa l'app riportata dall'integrazione (attributo `app_id`); se manca, la chiede lei alla
Fire TV ogni 10 secondi, solo mentre la dashboard è visibile e la Fire TV è accesa.

Vuoi l'app aperta anche nelle automazioni, per esempio per abbassare le luci quando parte un film? Serve un sensore, facoltativo:

1. Copia il blocco `template:` di [`examples/firetv_package.yaml`](examples/firetv_package.yaml) in un
   [package](https://www.home-assistant.io/docs/configuration/packages/) di Home Assistant.
2. Sostituisci ovunque `media_player.fire_tv` con la tua entità.
3. Controlla la configurazione e riavvia Home Assistant.
4. Nella card imposta `app: sensor.firetv_app`: da quel momento usa il sensore e non fa più richieste sue.

## Problemi comuni

| Problema | Cosa controllare |
|---|---|
| La card non compare o dà errore | Ricarica il browser svuotando la cache. Nell'app iOS: *Impostazioni → App Companion → Debug → Reimposta cache frontend*. |
| Un bottone è attenuato | Lo script indicato non esiste o non è disponibile, oppure manca `player`. «Spegni» è attenuato quando la Fire TV è già spenta. |
| Il badge dice sempre «Stick» | La card non riesce a leggere l'app aperta: controlla che `player` sia l'entità di Android Debug Bridge e ricarica la pagina. |
| L'app non si apre | Controlla che sia installata e che il nome del pacchetto sia giusto. |
| La TV non si accende | Molte TV da spente non rispondono in rete: indica in `tv_on` uno script che la accende, per esempio via infrarossi. |
| La TV resta su un altro ingresso | La card non cambia ingresso: attiva HDMI-CEC sulla TV, oppure usa uno `script` che lo selezioni. |

## Dove è stata provata

Su una Fire TV Stick 4K Max di 2ª generazione (Fire OS 8), usando gli script. L'apertura diretta delle app, senza script,
è stata provata solo in simulazione. Alcuni nomi di pacchetto dell'elenco non sono stati verificati su un dispositivo.
Se qualcosa non va, apri una [segnalazione](https://github.com/ilbagatta/firetv-summary-card/issues) indicando il modello della Fire TV.

## Licenza

GPL-3.0
