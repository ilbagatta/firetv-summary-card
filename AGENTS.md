# AGENTS.md — Fire TV Summary Card

Card Lovelace (`custom:firetv-summary-card`) con i bottoni di una Fire TV. Lingua: **italiano**, risposte brevi.

- `firetv-summary-card.js`: unico file servito, JS puro, **nessuna dipendenza e nessuna build**. Opzioni nel commento in testa, versione in `VERSION`.
- `APPS` = app conosciute (nome, icona, colore, script predefinito); `ROLES` = menu e off; `DEFAULTS` = bottoni senza `buttons:`. Un bottone lancia `script`, poi lo script predefinito se esiste, altrimenti `androidtv.adb_command`.
- Editor: chiede le app installate (`LIST`, risposta `APPS|…` in `adb_response`) e le mette in cima all'elenco; le voci di `APPS` con `own` compaiono solo se installate.
- Editor: `ha-form` di HA con selettore `object` multiplo; i predefiniti si scrivono in `buttons` solo quando si modifica l'elenco.
- `examples/firetv_package.yaml`: script e sensore di esempio.
- `*.local.*`: file dell'installazione di casa, esclusi da git (`sensore_app.local.yaml` = blocco del sensore da aggiungere al package di HA).
- Stile ripreso da `growbox-summary-card` e `print-view-card`: alone in alto, badge, corpo richiudibile, icone in un cerchio.
- App aperta, in ordine: sensore `app`, attributo `app_id` dell'integrazione, richiesta della card (`PROBE` via `androidtv.adb_command` ogni 10 s, solo a pagina visibile e chiavetta accesa; la risposta `FTV|pacchetto|stato` si legge da `adb_response`).

## Regole

- **La repo è pubblica**: niente host, IP, entità personali o token.
- Nomi e opzioni compatibili: le dashboard esistenti non vanno toccate.
- Nuova versione: `VERSION`, commit, tag `v<versione>` e release GitHub (`gh release create v<versione> --title v<versione> --notes "<frase breve>"`; mai `--generate-notes`). HACS propone l'aggiornamento solo con una nuova release.
