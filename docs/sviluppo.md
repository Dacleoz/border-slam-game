# Registro di sviluppo

1. **Requisiti.** Verificati il piano concordato, la pagina di crowdfunding, le band su SWARM e i metadati dei file forniti. La scelta finale è Atlas Forgotten, con il bonus precedente mantenuto da 1:44 a 2:06. Non sono state scaricate tracce da SWARM.
2. **Progetto.** Inizializzato Git sulla cartella vuota. Installati Phaser, Vite e i font locali per evitare richieste a servizi esterni durante una partita. Il caricamento audio usa il browser. Un solo indirizzo di sviluppo gestito con `send` serve l’MP3, comprese le richieste parziali.
3. **Regole.** Scritti e lanciati i test prima di creare i moduli del pit e del server. Confermato il fallimento iniziale, implementate le regole e aggiunti casi limite per punteggio, durata delle mosse e area di sostegno. Le regole sono separate dalla grafica e dal browser.
4. **Grafica.** Creati [copertina, logo e palco](grafica.md) con ImageGen. Disegnati in codice il pavimento, le pose, gli strumenti, le mani e le luci per animare la sala in Phaser. Il joystick e il tasto azione usano eventi puntatore distinti.
5. **Verifica mobile.** Provati con Chrome e Playwright viewport da telefono verticale e orizzontale, tablet e desktop. Corretti il taglio della scena durante la rotazione, il tasto di chiusura della guida e la pausa alla perdita del focus. Provati due tocchi simultanei, tastiera, schermo intero, audio, tuffo e caduta. Nessun dispositivo fisico è stato usato.
6. **Partita completa.** Riprodotto l’MP3 locale dall’inizio alla fine a velocità accelerata. Due pogo, prima e durante il bonus, hanno dato 30 punti. Verificati fine a 0:00, destinazione del pulsante di crowdfunding e azzeramento con Rigioca.
7. **Qualità.** Dieci test superati. Il modulo delle regole ha copertura di righe, funzioni e rami del 100%. Mancavano le utility crapper, dryer e mutator indicate da ub-mode. Usati come alternativa Node per la copertura, ESLint per la complessità ciclomatica, jscpd per la duplicazione e Stryker per i test di mutazione. Nessuna funzione dei sorgenti esaminati oltre 9 di complessità ciclomatica. Nessun clone rilevato nei sorgenti alla soglia di cinque righe e 45 token. I test delle regole rilevano tutte le 126 mutazioni di `src/pit.js`. Queste misure non equivalgono a un punteggio CRAP.
8. **Distribuzione.** Generata e provata localmente una build muta con durata simulata di 207 secondi. Nessun MP3, percorso personale o indirizzo di prova nella build. Vite segnala il modulo con Phaser da circa 1,22 MB, 336 kB compressi con gzip. Il gioco non è stato pubblicato. Il repository non ha un remoto configurato.
9. **Prova in rete.** Avviato il server sull’IPv4 Wi-Fi concordato e generato il QR locale. Rimossi il profilo temporaneo di consultazione, le dipendenze temporanee dei controlli e le prime anteprime superate. Il PC deve restare acceso e il dispositivo deve poterlo raggiungere sulla stessa rete.

## Nuove sfide nel pit

1. **Punto di partenza.** Confermati il piano, la presenza di Atlas Forgotten sul PC e i 10 test preesistenti. Conservati i comandi e i punti base. Il passaggio dal tuffo al surf ora registra anche l’istante iniziale, così la sfida misura il tempo continuo sulle mani.
2. **Regole.** Scritti e verificati i test prima di aggiungere combo, richiami, pericoli, gradi e record. Usato l’orologio del brano per mantenere la sincronizzazione in pausa. Aggiunto un caso per il tuffo che avviene nello stesso fotogramma in cui scade il tempo della security.
3. **Pericoli.** Scelti un primo avviso dopo 5 secondi, un intervallo di 9 secondi tra le occasioni di pericolo nel pit e 3 secondi sul palco. Birraio e mosher si alternano. La traiettoria o la pozza restano sulla posizione segnalata e si evitano con il joystick. Distinti a schermo i punti della singola mossa e il premio della combo.
4. **Risultati.** Separato il record nel browser dalla partita per poter collegare Firebase in futuro. Provati pareggi, dati corrotti, ricaricamento e memoria bloccata. Confermato che abbandonare una partita lascia invariato il record.
5. **Bilanciamento.** Simulate partite da 207 secondi a 30 e 60 fotogrammi al secondo. Un pogo ogni mezzo secondo da fermi ha dato 4.110 punti. Ripetendo le combo e seguendo le mani si sono raggiunti 13.500 e 13.420 punti. Sono prove automatiche di raggiungibilità della soglia di 9.000 punti.
6. **Interfaccia.** Provati con Chrome e Playwright tastiera, doppio tocco simultaneo, combo da 320 punti, avvisi, pausa, ripresa, risultato, collegamento all’evento e riavvio. Verificati schermi simulati da 320 × 568 a 1280 × 720, anche in orizzontale. Riprodotto l’intero MP3 accelerando dopo la prima combo, con tutti e quattro i richiami e fine a 3:27. Manca una prova su telefono fisico.
7. **Qualità.** Tutti i 27 test passano. Copertura Node del 100% di righe, funzioni e rami per pit, sfide e risultati. In assenza di crapper, dryer e mutator, usati ESLint, jscpd e Stryker. Nessuna funzione oltre 9 di complessità ciclomatica e nessuna duplicazione da 5 righe e 45 token. Su sfide e risultati i test rilevano 279 mutazioni su 281. Restano due varianti equivalenti nei percorsi di partita provati, una sul controllo del primo intervallo e una sulla lettura del pericolo precedente.
8. **Consegna locale.** Generata e provata la build senza audio. L’MP3 e il percorso personale restano fuori da dist. Vite segnala ancora il modulo Phaser da circa 1,22 MB, 337 kB compressi con gzip. Rimosse le dipendenze temporanee di verifica. Nessun commit, push o pubblicazione.

## Mic Grab e animazioni arcade

1. **Regole del palco.** Confermati i 27 test iniziali. Riprodotti nei nuovi test il tuffo tardivo e la mancanza di recupero. Separati il termine dei 3 secondi della security e l’istante del Mic Grab. Il primo tocco vicino al cantante sulla destra durante il breakdown dà 200 punti. Solo il secondo tocco avvia il tuffo. Entrambi rispettano la distanza di 380 ms tra azioni.
2. **Impatti.** Un solo stato di recupero segue il tempo della canzone. La birra fa cadere e rialzare sul posto, il mosher spinge di un tratto pari al 16% della larghezza del pit e la security lancia nelle prime file. Verificati la scadenza esatta, la protezione dai colpi ripetuti e il ritorno immediato dei comandi alla fine della reazione.
3. **Grafica.** Aggiunti il cantante dai capelli turchesi, il microfono, le pose di urlo e caduta e gli effetti degli impatti. Posizionati il cantante e il microfono in modo che l’urlo funzioni anche su schermi larghi e la presa della guardia resti visibile. Aggiornata la guida dei comandi.
4. **Prova in Chrome.** Verificati con Playwright schermi emulati da 320 × 568, 390 × 844, 740 × 360 e 1280 × 720, tocchi e tastiera, pausa durante la caduta, fine della canzone durante il lancio, record e riavvio. La prova non ha usato un telefono fisico.
5. **Partita completa.** Riprodotto Atlas Forgotten tramite il server Wi-Fi, accelerando le sezioni esterne alla prova del microfono. Con i tocchi durante il breakdown il punteggio è salito a 100 per la salita, 300 con il Mic Grab e 700 con il tuffo e la sfida. Verificati il finale a 207 secondi e il riavvio. Provata anche la build muta.
6. **Controlli.** Tutti i 33 test passano. Copertura Node del 100% di righe, funzioni e rami per pit, sfide e risultati. In assenza di crapper, dryer e mutator, usati ESLint, jscpd e Stryker. Nessuna funzione supera 9 di complessità ciclomatica, nessuna duplicazione alla soglia di 5 righe e 45 token. Rilevate tutte le 409 mutazioni di pit e sfide. Il modulo Phaser continua a generare un avviso di dimensione in fase di build. Nessuna modifica alle dipendenze del gioco, alla traccia o al salvataggio.

## Eventi di folla

1. **Regole.** Scritti prima i test. Circle pit, Wall of death, Coro e Accendini riusano il sistema dei richiami. I tempi sono provvisori e vanno regolati a orecchio sul brano.
2. **Scena.** Disegnati il cerchio che gira, la folla che si apre e si richiude, la zona del via e gli accendini.
3. **Animazioni.** Il giocatore si gira nella direzione di marcia, oscilla a ogni passo, si allunga nel salto, si schiaccia all'atterraggio e respira da fermo. Il pubblico salta a tempo, fa headbanging o ondeggia. Negli Accendini tre fan su quattro alzano l'accendino, che ha una fiamma tremolante, e la sala si oscura.

## Carica, pogo a tempo e regia

1. **Problema.** Nelle simulazioni, muoversi e cliccare a caso dava 8.220–9.890 punti, con la Leggenda a 9.000. Gli eventi si potevano ignorare e avevano orari scritti per un solo brano.
2. **Canzoni.** `src/songs.js` contiene solo i dati del brano: durata, fine della musica e mappa del tempo. Atlas Forgotten alterna circa 171 e 169 BPM (170 in un tratto), quindi un solo valore andrebbe fuori tempo. Si usa il battito dimezzato, circa 85 al minuto. I valori vengono dall'analisi dell'MP3 e vanno confermati a orecchio.
3. **Regia.** `src/director.js` crea una scaletta diversa a ogni partita da durata, battiti e un seme casuale. Tutorial di 12 secondi, solo eventi facili nel primo terzo, almeno un Wall of death, Ultimo giro in chiusura. In sviluppo `?seed=3` ripete la stessa scaletta.
4. **Carica.** `src/hype.js` contiene tutti i valori da tarare: guadagni, perdite, soglie 35 e 70 con punti ×2 e ×3, stanchezza per i tuffi ripetuti. In alto si sale più piano e la sala si raffredda.
5. **Wall of death.** Si sceglie un lato, si tiene premuto e si rilascia sul VIA. Perfetto entro 70 ms, Buono entro 130 ms.
6. **Mobile.** Solo verticale. In orizzontale il gioco va in pausa e invita a ruotare il telefono. La sincronia per le cuffie Bluetooth si regola dalla pausa. La tastiera resta per le prove su PC.
7. **Scena.** Phaser usa WebGL quando disponibile, perché con Canvas le tinte non hanno effetto. Il disegno segue i pixel reali dello schermo fino a 2×. Con "riduci movimento" attivo non ci sono scosse né fermi immagine.
8. **Taratura.** I test `balance-*` simulano 20 scalette su tre brani, di cui due fittizi. Chi clicca a caso resta Nuova leva, chi va a tempo senza eventi arriva al massimo a Mosher, chi va a tempo e completa gli eventi diventa Leggenda, chi parte male può ancora chiudere con il locale in fiamme.
9. **Record.** Il punteggio ha una chiave nuova per brano (`v2`). I record del vecchio regolamento restano salvati ma non vengono mostrati.

Per aggiungere un brano basta una voce in `songs.js`. Mancano ancora la schermata di scelta e il file audio nella build pubblica.

## Pubblico a zone e imprevisti

1. **Zone.** `src/zones.js` divide la sala in 6 parti. Un pogo a tempo scalda quella in cui ti trovi, un tocco fuori tempo la raffredda. Dove il pubblico è già caldo si guadagna il 50% o il 25%. Accenderle tutte insieme dà un premio, al massimo ogni 30 secondi. Sostituisce la vecchia regola nascosta sui pogo ripetuti.
2. **Imprevisti.** `src/surprises.js` contiene birra, mosher, crowd surfer e fan a terra, sempre uno alla volta. La regia li mette in scaletta: gli ultimi due solo nelle pause, dopo il primo terzo. Un evento che inizia li cancella senza penalità.
3. **Risposte.** Il mosher arriva sul battito e si respinge con un pogo Perfetto. Il surfer si rilancia a tempo, se cade resta a terra. Due tocchi a tempo rialzano un fan, che entra nella crew.
4. **Crew.** Fino a 3 fan. Ognuno assorbe un colpo di birra, mosher o surfer. Security e Wall of death restano a carico del giocatore.
5. **Taratura.** Con le nuove fonti di punti le soglie dei gradi sono 37, 60 e 95 punti al secondo. Chi clicca a caso resta sempre al primo grado.
6. **Scena.** Il pubblico mostra il calore con colore e pose, ha altezze diverse e sagome scure in fondo. Pavimento nuovo in verticale con scotch, bicchieri, scarpe e retino. Con il locale in fiamme si accendono le fiamme sul palco.
7. **Peso.** Copertina, titolo e palco sono in WebP. Gli originali restano in `art/`, fuori dalla build.
8. **Prova.** Nel browser a 390 × 844 e 320 × 568, con un giocatore automatico e salti nel brano: spallata, rilancio, colpo del surfer, fan rialzato e ignorato, colpo assorbito, sala accesa, finale e riavvio. Restano da provare un telefono vero e la sincronia a orecchio.

## Circle pit con l'analogico e frasi ritmiche

1. **Misura iniziale.** Su 40 partite simulate, pogare a tempo da fermi dava circa 7.900 punti e girando la sala 9.800, quasi sempre da Mosher. Il giocatore era molto più veloce del cerchio da seguire.
2. **Circle pit.** `src/circle.js` contiene le regole, in 16 battiti: corsa, spinte (battiti 6–8), sprint, spallata sul battito 16. La rotazione si misura in giri per battito nel verso giusto. Le frecce valgono Perfetto entro 100 ms e Buono entro 200 ms, più larghe del pogo perché il pollice sull'analogico è meno preciso. Una caduta dura 1,6 battiti e toglie un quarto del premio, fino alla metà.
3. **Secondo Circle pit.** La regia lo mette nella seconda metà del brano vero, con tre frecce e inversione del verso. Nei brani molto corti può mancare.
4. **Frasi.** `director.rhythm` crea frasi di quattro battiti, ripetute due volte e sempre più varie. Il tutorial non ha pause. Mosher e surfer non arrivano mai su una pausa.
5. **Punti.** Pogo da 20/10 a 16/8, sala accesa da 200 a 100. Il solo pogo non supera il 69,9 di Carica, ma tiene acceso un locale già in fiamme. Soglie dei gradi: 48, 65 e 85 punti al secondo. I record usano la chiave `v3`, quelli precedenti restano salvati ma non vengono mostrati.
6. **Taratura.** Nei test `balance-*` chi va a tempo da fermo, chi preme su ogni battito e chi gira la sala senza fare gli eventi resta Nuova leva. Chi fa anche gli eventi diventa Leggenda.
7. **Scena.** Quattro pose di corsa e una di spinta in `art.js`. I corridori sono 22, in sei branchi irregolari. Il gesto richiesto compare vicino al personaggio e attorno al joystick.
8. **Prova.** 103 test passati. Nel browser a 390 × 844 e 320 × 568, con un giocatore automatico che usa il joystick a schermo e salti nel brano: vittoria, caduta e rialzo, inversione, spallata, finale e riavvio. Restano da provare un telefono vero e la comodità del gesto.

## Pogo a fasi, palco da aprire e Remata

Questa sezione sostituisce nastro, frasi ritmiche, combo, stanchezza dei tuffi e raffreddamento delle zone descritti sopra.

1. **Ciclo del palco.** `src/zones.js` accende il settore più vicino al giocatore e, in caso di errore, spegne il più lontano. Con 6 settori `p.gate` diventa vero e `action()` propone Sali al posto di Poga. Coro, Stage dive e Mani in alto aprono il palco da soli, Tutti nel pit lo lascia aperto se riesce. Con il palco aperto il pulsante torna come Spallata solo se il mosher è vicino.
2. **Giro completo.** Vale quando si arriva in fondo. Dopo il giro la sala è spenta.
3. **Remata.** `src/rowing.js` contiene le regole. `src/gesture.js` raccoglie ciò che condivide con `circle.js`: giudizio delle frecce, cadute, colpo finale e premio.
4. **Regia.** Primo evento da 20 secondi. Pausa di almeno 12,5 secondi prima degli eventi con un gesto nuovo, 4,5 prima di quelli basati su pogo o palco. Nei brani corti si tolgono prima gli eventi a rotazione, poi il secondo Circle pit, poi la Remata.
5. **Punti.** Evento 400, giro completo 100, tuffo 60, salita 30, surf 10 al secondo. Soglie dei gradi: 35, 96 e 118 punti al secondo. I record usano la chiave `v4`, quelli precedenti restano salvati ma non vengono mostrati.
6. **Taratura.** In media, sul brano vero: a caso 16 punti al secondo, solo pogo a tempo 14, solo giri di palco 72, tutto con precisione 146. I test richiedono Nuova leva per i primi due, Mosher per il terzo, Leggenda per l'ultimo.
7. **Scena.** Quattro pose da seduti in `art.js`. Ventidue rematori e un capitano, con la tirata che parte dalla prua e arriva a poppa. Il pubblico attorno fa il mare. Quando il palco è aperto la folla lascia un varco e le frecce a terra indicano la strada.
8. **Prova.** 108 test passati. Nel browser a 390 × 844 e 320 × 568, con un giocatore automatico e salti nel brano: ciclo completo, discesa all'inizio di un evento, Remata vinta e persa con caduta in mare, Circle pit, Wall of Death, finale e riavvio. Restano da provare un telefono vero e la comodità del su e giù.
9. **Leggibilità.** Joystick ridotto da 101 a 70 pixel su uno schermo da 390, con un'area sensibile più larga del disegno e la stessa corsa del pollice. L'anello del battito è disegnato sopra il pubblico, con bordo scuro e lampo sul battito. I suggerimenti stanno tutti in alto e il campo finisce sopra il joystick, così niente copre l'anello.
10. **Palco più visibile.** Su uno schermo da 390 × 844 il palco passa da 176 a 203 pixel. Il pubblico è più piccolo del 13%, il protagonista del 10%, la band e il cantante sono più grandi. Stato e suggerimento stanno su una sola riga: accanto al suggerimento restano solo i numeri. Provato anche a 320 × 568, a 60 fotogrammi al secondo.
11. **Wall of Death più corto.** Dall'inizio al VIA passano poco più di 6 secondi invece di 10 (`READY` in `director.js`). Il tempo liberato va alle pause lunghe fra gli eventi.
12. **Eventi e tuffo separati.** Un evento non inizia mentre il giocatore è sul palco, in volo o sulle mani: riparte dal battito in corso appena torna nel pit, con la stessa durata, e se serve sposta quello dopo. L'Ultimo giro finisce comunque con il brano. Surfer e fan a terra arrivano solo con il palco chiuso. In 60 partite simulate nessuna sovrapposizione, tutti gli eventi giocati, ritardo massimo 5 secondi.
13. **Mosher più rapido.** Arriva 1,9 secondi dopo l'avviso, più l'attesa del battito, invece di 3,2. Corre anche il 20% più veloce.
14. **Una cosa alla volta.** `stageFree()` in `pit.js` tiene chiuso il palco durante un evento non ancora concluso e mentre c'è un surfer o un fan a terra. Se la sala era già accesa, si sale appena finisce.
15. **Quattro persone da aiutare.** Una per ogni pausa lunga, alternando surfer e fan a terra: due e due nel brano vero. Se il palco è aperto o manca poco all'evento, aspettano, anche fino alla pausa dopo. In 60 partite simulate di chi usa il palco sono arrivate sempre tutte e quattro.

## Refactoring a funzionalità invariate

1. Prima delle modifiche sono passati i 112 test esistenti e la build di produzione. Per confrontare il comportamento ho registrato lo stato finale di 24 partite sul brano reale, con gli otto giocatori simulati e i semi 0, 7 e 19.
2. Circle pit e Remata ora condividono il calcolo del battito relativo, l’avvicinamento al gruppo, il recupero da una caduta e il colpo finale. Ho rimosso la cronologia delle frecce e il contatore delle remate, che il gioco scriveva senza mai leggere. Sono passati i 15 test dei due eventi.
3. Ho riusato la regola di apertura del palco nei suggerimenti e la regola del tocco a tempo per pogo e soccorso. Mosse, eventi e imprese usano lo stesso moltiplicatore del turno. Sono passati i 50 test di pit, sfide e imprevisti. In tutte le 24 partite lo stato finale coincide con quello ottenuto prima del refactoring.
4. Le posizioni di corridori e rematori sono in `src/formations.js`. La scena calcola il battito del gruppo una volta per fotogramma e riusa l’angolo del cerchio per pista e corridori. Nel browser ho avviato una partita con il seme 1 e verificato sul canvas la pista del Circle pit, la barca e la freccia della Remata. La console non ha segnalato errori durante la prova.
5. Dopo il refactoring sono passati gli stessi 112 test e la build di produzione. Vite segnala ancora la dimensione del modulo che include Phaser. Con gli strumenti di qualità già scelti per il progetto, jscpd ha rilevato zero cloni alla soglia di cinque righe e 45 token. ESLint ha misurato la complessità ciclomatica, con alcune funzioni ancora sopra 9. Il punteggio CRAP non è stato misurato. Stryker su `gesture.js` con i 15 test dei due eventi ha rilevato 132 mutazioni su 184. La suite di test è rimasta quella esistente.

## Slide all'ingresso

1. Sette slide saltabili sostituiscono la schermata "Come si gioca". Compaiono da "Entra nel pit", non da "Rigioca". Intanto si preparano scena e musica.
2. Le foto in `public/guide/` sono schermate del gioco: vanno rifatte se cambia la grafica. Il joystick animato è lo stesso della partita (`.stick` in `style.css`).
3. "Salva i fan" spiega Rialza (fan a terra, due tocchi a tempo) e Rilancia (fan in volo, un tocco). Nel gioco non capitano mai insieme: la foto unisce due schermate, semi 2 e 1.

## Wall of death più chiaro

1. **Niente ritmo.** Durante la carica non c'è più l'anello del battito: faceva credere di dover toccare a tempo. Resta in pogo, soccorso, surfer e spallata.
2. **Conto.** 3, 2, 1 e VIA! hanno un elemento loro (`#count`), più di tre volte più grande degli annunci, e restano fermi fino al numero dopo. Intanto i secondi in alto spariscono: un solo conto alla volta. Al VIA suggerimento e pulsante dicono "Rilascia!".
3. **Rilascio.** Vale da 130 ms prima a 350 ms dopo il VIA (`LATE` in `pit.js`), così riesce anche chi aspetta di leggere la scritta. Perfetto resta entro 70 ms. La folla si chiude in 0,6 secondi invece di 0,4.
4. **Slide.** Testo e foto rifatti: la vecchia mostrava l'anello.
5. **Prova.** Nel browser a 390 × 844 e 320 × 568, con un orologio simulato: rilascio a 0,3 secondi dal VIA, rilascio in anticipo, mai rilasciato, mai premuto, pausa durante il conto e Rigioca. Resta da provare un telefono vero.
