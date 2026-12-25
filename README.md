# Dentro un orologio meccanico

Pagina interattiva in 3D che spiega come funziona un orologio meccanico: scorrendo, l'orologio si smonta in una vista esplosa e ogni capitolo mostra una parte del movimento mentre lavora.

## Avvio

Non serve alcuna build. Dalla cartella del progetto:

```sh
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>. Font e librerie sono nel repository: la pagina non contatta server di terze parti e funziona anche senza connessione.

## Struttura

| File | Contenuto |
| --- | --- |
| `index.html` | Testi e comandi degli otto capitoli |
| `privacy.html` | Informativa privacy e cookie |
| `css/style.css` | Palette, tipografia, layout per telefono e desktop |
| `js/movement.js` | Modello 3D: ruote, scappamento, bilanciere, ponti, cassa |
| `js/app.js` | Luci, regia legata allo scroll, etichette, comandi, suono |
| `vendor/` | Librerie, copie non modificate |
| `fonts/` | Font, con le loro licenze |
| `licenses/` | Licenze delle librerie |

## Come è calcolato il movimento

Ogni angolo deriva da un solo tempo, in `Watch.update()`.

| Coppia | Denti | Rapporto |
| --- | --- | --- |
| Bariletto → centro | 80 / 12 | 6,67 |
| Centro → terza | 80 / 10 | 8 |
| Terza → secondi | 75 / 10 | 7,5 |
| Secondi → scappamento | 84 / 7 | 12 |
| Minuteria | 36 / 12 × 40 / 10 | 12 |

Il bilanciere batte a 3 Hz (21.600 alternanze all'ora) e la ruota di scappamento ha 15 denti. È un modello didattico: i rapporti sono coerenti, ma non copiano un calibro reale. La curva carica/ampiezza è indicativa.

## Componenti di terze parti

| Componente | Uso | Licenza |
| --- | --- | --- |
| [Three.js](https://threejs.org) 0.160.0 | Modello 3D | [MIT](licenses/three.txt) |
| [GSAP](https://gsap.com) 3.13.0 con ScrollTrigger | Esplosione e passaggi tra capitoli | [Standard "No Charge"](licenses/gsap.txt), non open source |
| [anime.js](https://animejs.com) 4.2.2 | Titoli lettera per lettera e contatori | [MIT](licenses/animejs.txt) |
| [Lenis](https://lenis.darkroom.engineering) 1.3.11 | Scroll morbido | [MIT](licenses/lenis.txt) |
| [Anybody](https://github.com/Etcetera-Type-Co/Anybody) | Titoli | [SIL OFL 1.1](fonts/OFL-Anybody.txt) |
| [Instrument Sans](https://github.com/Instrument/instrument-sans) | Testi | [SIL OFL 1.1](fonts/OFL-InstrumentSans.txt) |

## Licenza

Il codice del progetto è di jbrodo, con [licenza MIT](LICENSE). I componenti in `vendor/` e `fonts/` non rientrano nella licenza MIT del progetto e mantengono la propria: in particolare GSAP non è open source.

## Privacy

Il sito non usa cookie né tracciamento. Vedi l'[informativa](privacy.html).
