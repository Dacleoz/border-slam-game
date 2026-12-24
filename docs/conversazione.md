# Riassunto della conversazione

Aggiornato al 24 dicembre 2026. Raccoglie obiettivi, decisioni e proposte. I dettagli tecnici sono nel [registro di sviluppo](sviluppo.md).

## Obiettivo

Il gioco dava la sensazione di cliccare a caso per fare punti, senza uno scopo. Va reso più coinvolgente fino a fine canzone e più bello, mantenendo lo stile fumettoso.

## Problemi trovati

- Chi si muoveva e cliccava a caso otteneva 8.220–9.890 punti, con il grado massimo a 9.000.
- Gli eventi valevano poco e si potevano ignorare.
- La musica non influiva sul gioco e gli eventi avevano orari scritti per un solo brano.
- I personaggi in gioco erano piccoli, simili fra loro e lontani dalla qualità della copertina.

## Decisioni prese

| Tema | Decisione |
|---|---|
| Piattaforma | Solo mobile, in verticale |
| Eventi | Indipendenti dalla canzone, con ordine variabile |
| Altre canzoni | Sviluppo futuro, già previsto nella struttura dei dati |
| Brano attuale | I diritti per pubblicarlo ci sono |
| Disegni | Per ora solo con l'IA |
| Trenino del pit | Escluso |
| Comandi del Circle pit | Analogico da ruotare per correre, poi da spingere verso le frecce a tempo |
| Caduta nel Circle pit | Il gruppo ti rialza, si può ancora vincere con un premio ridotto |
| Ruolo del pogo | È una fase: 6 poghi a tempo accendono la sala e aprono il palco |
| Nastro del ritmo, pause e doppi colpi | Tolti: distraevano. Resta l'anello ai piedi |
| Anello del battito | Sempre in primo piano, anche in mezzo agli altri personaggi |
| Joystick | Piccolo, per lasciare spazio alla scena |
| Palco | Più alto del 15%, con personaggi un po' più piccoli e una sola riga di scritte |
| Remata | Analogico su e giù, più due onde laterali |
| Chi poga soltanto | Resta sempre Nuova leva |
| Corridori e rematori | Disegnati in codice |
| Commit e push | Nessuno senza richiesta esplicita |

## Prima fase: completata

- Carica del pubblico come obiettivo, con punti ×2 e ×3 e possibilità di recupero nel finale.
- Pogo a tempo, con Perfetto, Buono e Fuori tempo.
- Regia che crea una scaletta diversa a ogni partita.
- Nuovo Wall of Death: scegli un lato, tieni premuto, rilascia sul VIA.
- Layout verticale, effetti, suoni, vibrazione e regolazione della sincronia.

Giudizio dopo la prova nel browser: "molto meglio".

## Seconda fase: completata, tranne il protagonista illustrato

- **Pubblico a zone:** pogare a tempo accende la zona in cui ti trovi. Conviene girare tutta la sala.
- **Crowd surfer in arrivo:** rilancialo a tempo. Se cade, diventa un fan a terra.
- **Fan a terra:** rialzalo con due tocchi a tempo ed entra nella tua crew, che assorbe i colpi.
- **Mosher:** parte circa un secondo prima di quanto faceva all'inizio. Si schiva, oppure si respinge con un pogo Perfetto.
- **Grafica in codice:** pubblico più vario che mostra il calore, pavimento vissuto, palco che cresce, immagini più leggere.
- **Protagonista illustrato:** richieste pronte in [grafica.md](grafica.md), immagini da generare a parte e poi integrare.

## Terza fase: completata e provata su telefono

Osservazione di partenza: il gameplay è molto migliorato, ma pogare a tempo bastava per fare punti e il Circle pit era poco divertente.

- **Circle pit:** corsa, spinte, sprint e spallata finale. Il gruppo corre a branchi e si spinge.
- **Secondo Circle pit:** sempre presente nel brano attuale, nella seconda metà, con tre frecce e "Cambio!" di verso.
- **Frasi ritmiche:** un nastro mostrava tocchi, doppi colpi e pause. Tolto nella quarta fase.
- **Tetto alla Carica:** il solo pogo arriva a ×2. Il ×3 si apre con eventi, salvataggi o palco.

Giudizio dopo la prova sul telefono: "molto meglio", ma il nastro distrae e il pogo è ancora continuo.

## Quarta fase: completata, da provare su telefono

- **Ciclo fra gli eventi:** poga, palco, tuffo, surf. Ogni Perfetto accende un settore, un Buono mezzo, un errore ne spegne uno. Con 6 settori il palco si apre e il pulsante Poga sparisce.
- **Giro completo:** arrivare in fondo sulle mani dà un premio, poi la sala va riaccesa. Sostituisce la combo.
- **Eventi durante il surf:** aspettano che tu sia tornato nel pit. Sul palco e sulle mani non arriva neanche nessuno da aiutare.
- **Palco durante gli eventi:** resta bloccato finché c'è un evento da giocare o qualcuno da aiutare, poi si può salire. Fanno eccezione Coro, Stage dive e Mani in alto, che si giocano sul palco.
- **Persone da aiutare:** in ogni partita due da prendere al volo e due da rialzare.
- **Remata:** 16 battiti. Tutti seduti, colpi lenti giù e su, due onde, remata veloce, salto finale. Tre errori di fila e finisci in mare: due fan ti ripescano e il premio cala.
- **Scaletta del brano attuale:** sempre due Circle pit, Remata e Wall of Death. Gli altri tre posti ruotano, poi l'Ultimo giro.

## Proposte rimandate

- Ultimo giro a tappe: corsa, muro e pogo finale. È la prima candidata.
- Accendini: ondeggiare l'analogico a tempo invece di stare fermi.
- Spallata direzionale: pogare con l'analogico verso chi ti sfida.
- Boss del pit: un mosher enorme che torna tre volte, sempre più difficile.
- Doppio o niente: a ×3 si rischia parte della Carica per un premio più alto.
- "Tutti giù!": la sala si accovaccia e salta al via. Somiglia al Wall of Death.
- Nuova versione del Coro.
- Mosher rotante e fan che filma col telefono.
- Richieste del pubblico con i fumetti.
- Pubblico e band ridisegnati con l'IA, dopo la prova di stile sul protagonista.
- Schermata di scelta della canzone e file audio nella build pubblica.

## Proposte scartate

- Trenino del pit, per scelta.
- Fumo o buio come ostacolo: su telefono tolgono leggibilità.
- Avventura a tappe dall'ultima fila al palco: sarebbe quasi un altro gioco.

## Da provare

- Fluidità su un telefono vero.
- Rotazione dell'analogico con il pollice: comodità, velocità richiesta e tolleranza delle frecce.
- Remata: comodità del su e giù e ritmo della parte veloce.
- Ciclo del palco: capire senza spiegazioni che bisogna accendere la sala, e se le pause fra gli eventi durano il giusto.
- Sincronia a orecchio: BPM e primo battito vengono da un'analisi automatica.
- Partita di circa 5 persone senza spiegazioni: devono saper dire qual è l'obiettivo.
