# Station Atlas · Firenze Santa Maria Novella

A real-time WebGL diorama of Florence's terminus. The opening camera looks across the piazza toward the passenger building and the railway approaches at golden hour.

## Launch

From this directory, with Node.js 18 or newer and npm installed, run

```sh
npm start
```

Open [the viewer](http://localhost:5173/) in a WebGL 2 browser with hardware acceleration. Three.js r180, the controls, texture maps and reflection environment are included in the project. The viewer runs offline. The server reads an optional `PORT` environment variable.

## Stazione live

[Apri Station Atlas](https://icelordf.github.io/diorama-FSMN/). Scegli **Stazione live** per consultare le partenze e gli arrivi delle prossime sei ore, in ora italiana. Il tabellone indica l’orario programmato, l’eventuale previsione, il ritardo o l’anticipo e il binario comunicato. Un trattino indica un dato assente. I feed riportano le corse coperte da Trenitalia e Italo. L’ora dell’ultima emissione è indicata per operatore.

Il browser consulta BusOne ogni minuto con uso personale e contatto pubblico del progetto. I dati più vecchi di cinque minuti perdono lo stato live. Il programma statico resta leggibile. I convogli visibili in modalità live richiedono un aggiornamento valido, un binario operativo e un modello della famiglia corrispondente. Avvicinamento, sosta, imbarco e composizione sono rappresentativi. Il tipo commerciale FR, ad esempio, può essere rappresentato da un Frecciarossa 1000. **Simulata** riprende la dimostrazione anche senza rete.

Un clic o un tocco sul convoglio live, oppure sulla sua riga nel tabellone, apre la scheda delle fermate. Firenze SMN è evidenziata. Arrivi e partenze sono espressi nell’ora locale italiana, con indicazione degli orari previsti ed effettivi disponibili. **Segui in 3D** porta la camera al convoglio. Il tabellone distingue binari programmati, previsti ed effettivi, anche quando il binario di arrivo differisce da quello di partenza. Per Trenitalia la fonte aggiuntiva è il SIRI-ET di BusOne. Un aggiornamento VehiclePositions con stato STOPPED_AT può mostrare un convoglio già in sosta prima della partenza.

Un workflow giornaliero rigenera l’indice di Firenze sul ramo `station-data`; il sito lo legge direttamente e dispone anche di una copia inclusa. Per aggiornare manualmente quella copia eseguire `python3 scripts/index_station.py`. Crediti, fonti originali e condizioni del servizio sono in [SOURCES.md](SOURCES.md). La licenza MIT si applica al codice originale del progetto. Per dati e materiali di terzi valgono le rispettive condizioni.

## Explore

**WASD** sposta la camera in orizzontale. Le **frecce** cambiano la direzione dello sguardo e **Page Up / Page Down** alzano o abbassano la quota. Per riprendere la visita automatica premi **Tour**. **Biglietteria** apre la vista dei portali del Salone Biglietti.

Nel tabellone live, selezionando una corsa ferma al binario, la camera si avvicina al convoglio mentre si apre la scheda. Puoi riaprirla cliccando sul treno in 3D. Una partenza effettiva o un aggiornamento della posizione oltre Firenze fa ripartire il convoglio dall’ultimo punto visualizzato. Se c’è soltanto una previsione, il movimento segue l’orario stimato quando il feed non mostra più il treno in sosta. I display di testata riportano le partenze per binario. I numeri delle carrozze seguono la formazione del modello nel diorama.


| Control | Action |
| --- | --- |
| Drag or use one finger | Orbit |
| Wheel or pinch | Zoom |
| Right-drag or move two fingers together | Pan |
| Overview, Platform, Binario 16, Concourse, Underground | Move to a composed camera position |
| Cut roof / Restore roof | Expose the ticket hall and head concourse, keeping the façade in place |
| Tabellone | See the fictional service, destination, status and platform. Select a service to move the camera beside it. |
| Lighting control at upper right | Step through golden hour, blue hour, night and daylight. The cycle then continues. |
| Playback controls | Pause railway activity or cycle through 1×, 3× and 8× speed |
| Tour | Toggle automatic camera direction |

Taking control suspends the tour immediately. After release it waits 6.5 seconds before easing back toward its shot. The automatic sequence waits for a moving train at the throat, follows it, descends to platform level, visits the concourse and gallery section, enters the passage and returns to the piazza. The camera remains available while railway time is paused.

## Railway and architecture

The longitudinal axis follows the track fan toward the northwest, with Via Alamanni on the western side and Via Valfonda on the eastern side. Tracks 5–16 share the main buffer line. The walkway along 16 leads to the staggered eastern stub tracks 17 and 18. Tracks 1A–2 end farther back. The buffers of 3–4 sit farther back again. The Palazzina Reale occupies the eastern side. The opposite edge cuts through the choir of the basilica.

The Frecciarossa 1000 has eight cars over 202 m, the ETR 521 Rock has five over 136.8 m, the ETR 485 has nine over 236.6 m, and the AGV 575 has eleven over its nominal 200 m. The Rock has two levels of windows and ten passenger doorways per side. The AGV has twelve bogies with shared intermediate articulation. Each vehicle has a cab at either end. Every coach follows the centreline through the approach.

One clock drives the boards, trains, door leaves, boarding groups, signals, points, tram and lighting. At 1×, one real second advances the timetable by one second. The exhibition compresses the solar cycle into sixteen timetable minutes. The clock readout shows railway time. The lighting control changes the solar phase independently of service times.

The Frecciarossa and Italo services share an eastern approach reservation. The regional service uses the western approach and the Frecciargento uses the central approach. Routes remain locked throughout a movement, including clearance of the last coach. Conflicting services wait, doors open only during a platform stop, and the end lights swap during the reversal. Offstage trainsets take on a new service identity before returning.

## Reconstruction limits

The passenger building, western setbacks, pavilion, platform pairings and underground shop groups follow the cited plans. The approach fan and adjoining city blocks are compressed to fit the rectangular exhibit. The gallery section depicts the shopping spine and representative vertical connections. The display signs, shop fittings and timetable are fictional. Coach dimensions and formations follow operator data. Cab surfaces, window bays, rooftop equipment and passengers are artist-built interpretations. The renders show the resulting level of detail.

See [the reference register, asset licenses and credits](SOURCES.md).

## Verification

Run the deterministic traffic check with `npm run verify:traffic`. It covers three simulated hours and checks route exclusivity, simultaneous independent movements, held trains, buffer clearance, stationary door operation, reversal and offstage recycling.

With the viewer running, `npm ci` installs the optional pinned browser-test dependency. Run `node verification/capture.mjs` to recreate the views and exercise mouse and emulated touch inputs. It uses Google Chrome at `/usr/bin/google-chrome`. Set `CHROME_BIN` to use another Chromium executable or `ATLAS_URL` to change the viewer address. On Linux with an available accelerated X display, `ATLAS_HW=1` selects native OpenGL for the test browser.

| Rendered view | Daylight | Darkness |
| --- | --- | --- |
| Whole diorama | [Overview](verification/renders/overview-day.png) | [Overview](verification/renders/overview-night.png) |
| Platform height | [Platform](verification/renders/platform-day.png) | [Platform](verification/renders/platform-night.png) |
| Underground section | [Gallery](verification/renders/gallery-day.png) | [Gallery](verification/renders/gallery-night.png) |

Additional captures show the [opening](verification/renders/opening.png), [Rock](verification/renders/rock-platform.png), [Italo](verification/renders/italo-platform.png), [concourse](verification/renders/concourse-golden.png), [passage interior](verification/renders/passage-night.png), [overlapping departures](verification/renders/overlapping-departures.png) and [portrait layout](verification/renders/mobile.png).

The three-hour simulation check completed 26 Frecciarossa, 29 Rock, 27 Italo and 29 Frecciargento returns, with 5,708.5 seconds of overlapping movements and 533 seconds of route holds. The browser check exercises mouse and emulated touch, roof controls and every tour stop.

Il controllo `npm run verify:live` verifica ritardi, soppressioni, capolinea, dati scaduti e attraversamento delle porte. `node verification/live-browser.mjs` controlla il tabellone reale e il rientro nella simulazione. Sono disponibili le viste del [binario 16 e dei due tronchini](verification/renders/binario-16.png), del [Frecciarossa](verification/renders/freccia-platform.png), del [Frecciargento](verification/renders/argento-platform.png) e del [tabellone live](verification/renders/stazione-live.png).

In stazione, **Concourse** inquadra la galleria di testa, **Biglietteria** mostra il salone verso i binari e **Sportelli** inquadra i banchi numerati. Il menu **Accessi** apre l’ingresso dalla piazza, le scale mobili, la fontana o il corridoio dei negozi. I tabelloni interni mostrano contemporaneamente arrivi e partenze nella modalità selezionata. I varchi vetrati seguono gli stati delle soste rappresentate nel diorama.
