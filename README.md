# Dentro un orologio meccanico

Pagina interattiva in 3D che spiega come funziona un orologio meccanico: scorrendo, l'orologio si smonta in una vista esplosa e ogni capitolo mostra una parte del movimento mentre lavora.

## Avvio

Non serve alcuna build. Dalla cartella del progetto:

```sh
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>. Le librerie e i font arrivano da CDN, quindi serve una connessione.

## Struttura

| File | Contenuto |
| --- | --- |
| `index.html` | Testi e comandi degli otto capitoli |
| `css/style.css` | Palette, tipografia, layout per telefono e desktop |
| `js/movement.js` | Modello 3D: ruote, scappamento, bilanciere, ponti, cassa |
| `js/app.js` | Luci, regia legata allo scroll, etichette, comandi, suono |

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

## Librerie

- [Three.js](https://threejs.org) 0.160.0: modello 3D
- [GSAP](https://gsap.com) 3.13.0 con ScrollTrigger: esplosione e passaggi tra capitoli
- [anime.js](https://animejs.com) 4.2.2: titoli lettera per lettera e contatori
- [Lenis](https://lenis.darkroom.engineering) 1.3.11: scroll morbido
