# Fire TV Summary Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![Release](https://img.shields.io/github/v/release/ilbagatta/firetv-summary-card)](https://github.com/ilbagatta/firetv-summary-card/releases)
[![License](https://img.shields.io/github/license/ilbagatta/firetv-summary-card)](LICENSE)

Card Lovelace per comandare una Fire TV: chiusa mostra lo stato della TV e l'app aperta, un tocco la apre sui bottoni delle app.
Alone, icona e badge prendono il colore dell'app in primo piano. Ogni bottone lancia uno script di Home Assistant.

## Installazione

### HACS

[![Apri la repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ilbagatta&repository=firetv-summary-card&category=plugin)

Il pulsante apre HACS sulla tua istanza di Home Assistant e aggiunge la repository; poi premi **Scarica** e ricarica il browser.

In alternativa, a mano:
1. HACS → menu ⋮ → *Repository personalizzati* → `https://github.com/ilbagatta/firetv-summary-card`, tipo **Dashboard**.
2. Installa *Fire TV Summary Card* e ricarica il browser.

### Manuale
Copia `firetv-summary-card.js` in `/config/www/` e aggiungi la risorsa `/local/firetv-summary-card.js` (tipo *JavaScript module*).

## Cosa serve

L'integrazione **Android Debug Bridge** collegata alla Fire TV. Le app si aprono direttamente da lì, senza scrivere script.

## Configurazione

Dall'editor visuale scegli la Fire TV e, in *App da mostrare*, aggiungi, modifica, togli o trascina le app. Le più comuni sono
già in elenco con nome, icona e colore; per le altre scrivi il nome del pacchetto (per esempio `com.esempio.app`).

```yaml
type: custom:firetv-summary-card
player: media_player.fire_tv        # la Fire TV
tv: media_player.tv                 # opzionale: la TV a cui è collegata
tv_on: script.accendi_tv            # opzionale: script che accende la TV (senza, media_player.turn_on)
app: sensor.firetv_app              # opzionale: app aperta, vedi sotto
title: Fire TV                      # opzionale
icon: mdi:television-play           # opzionale
expanded: false                     # opzionale: aperta all'avvio
buttons:                            # opzionale: le app da mostrare, nell'ordine voluto
  - role: menu                      # Home della Fire TV; «Accendi» quando la TV è spenta
  - package: com.netflix.ninja      # app in elenco: nome, icona e colore automatici
  - package: com.esempio.app        # altra app
    name: La mia app
    icon: mdi:star
    color: [255, 160, 0]
    script: script.la_mia_app       # opzionale: lanciato al posto dell'apertura diretta
  - role: "off"                     # spegne la Fire TV
```

Se `tv` è indicata ed è spenta, aprire un'app accende prima la TV. Se esistono, per i bottoni corrispondenti si usano gli script
`script.firetv_menu`, `firetv_tivimate`, `firetv_smarttube`, `firetv_netflix`, `firetv_nordvpn` e `firetv_spegni`: in quel caso
l'accensione della TV spetta allo script.

### App aperta

La card mostra l'app in primo piano e ne accende il bottone quando l'integrazione la riporta (`app_id`). Su alcune chiavette
non succede: in quel caso aggiungi il sensore di [`examples/firetv_package.yaml`](examples/firetv_package.yaml) e indicalo in `app`.

## Licenza

GPL-3.0
