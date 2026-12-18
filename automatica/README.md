# HMH Automatica · 1.3.2

Estensione opzionale di HMH Dashboard per Home Assistant. Usa il catalogo esistente dei display ESPHome. Non cambia il firmware né le impostazioni del display. Le schede sono native. Un modulo JavaScript locale genera la struttura di Lovelace con supporto facoltativo a Card Mod per la trasparenza.

## Installazione

Usa il [modulo JavaScript](home_assistant/www/hmh_dashboard/hmh-auto.js) e la [configurazione YAML](home_assistant/hmh-auto.yaml). Se usi già il display, verifica il catalogo esistente. Per la sola dashboard web puoi saltare la configurazione ESPHome.

1. Installa il catalogo come descritto nella [guida principale](../README.md#installazione-home-assistant) e verifica che sensor.ha_dashboard_catalog esponga catalogo ed entita.
2. Copia la cartella home_assistant/www/hmh_dashboard in /config/www/. Registra /local/hmh_dashboard/hmh-auto.js?v=1.3.2 come risorsa modulo JavaScript in Impostazioni → Dashboard → Risorse. Se hai già il modulo inline installato, non aggiungere una seconda copia.
3. Crea una dashboard vuota con percorso hmh-automatica. Incolla home_assistant/hmh-auto.yaml nell'editor della configurazione grezza e ricarica la pagina. Se cambi percorso modifica anche dashboard_path. Per un sensore rinominato aggiungi catalog sotto strategy.
4. Applica le etichette alle entità. Mantieni la modalità strategia. Assumere il controllo manuale sostituisce la generazione dinamica con schede statiche.

## Regole

- HMH Dashboard seleziona le entità dei domini supportati dal catalogo. Serve un'area sull'entità o sul dispositivo. I dispositivi raggruppati seguono l'area restituita dal catalogo. Le aree vuote non appaiono. Il meteo etichettato è nella pagina Casa.
- HMH Dashboard Chip crea badge di stanza tramite il catalogo. Il suffisso “- old” non è un alias.
- HMH Dashboard Calendario seleziona i calendari dell'agenda. Meteo e Agenda condividono la stessa sezione centrale e si spostano insieme. Senza meteo, Agenda resta autonoma.
- HMH Dashboard Energia Ingresso seleziona sensori di potenza per i grafici della rete. Usa unità coerenti per il confronto.
- `HMH Dashboard Sfondo` usa la prima entità `image.*` disponibile in ordine di ID con immagine locale fornita da Home Assistant come sfondo della sola vista Casa. Lo sfondo è centrato, fisso, al 45% di opacità e può essere ritagliato per coprire lo schermo. Se manca, resta lo sfondo del tema. Il cambio di immagine aggiorna la vista senza creare una scheda dedicata.
- Batterie e misure associate possono essere incluse dal catalogo insieme al dispositivo principale. La pagina Batterie riassume le batterie ausiliarie. Potenza mostra gli abbinamenti e gli ingressi. I grafici usano lo storico di HA.
- Le schede native ricevono gli stati in tempo reale. La strategia confronta struttura e capacità quando cambia il catalogo. I cambi di registro aggiornano le sezioni aggiuntive. Se il catalogo non ha ancora recepito una modifica, controlla i suoi attributi. Dopo l'installazione ricarica il browser con Ctrl+F5.
- L'ordine personalizzato memorizzato sul singolo pannello non viene importato. La disposizione dipende dalla larghezza disponibile. La visibilità della dashboard segue i permessi di HA e la configurazione della barra laterale.

## Test e rimozione

Esegui node tests/test.mjs dalla cartella `automatica` con Node 22 o successivo. I dati sintetici non contengono l'inventario della casa. Per un controllo opzionale passa come primo argomento un JSON degli attributi del sensore. Il test non si collega ad HA.

Per rimuovere l'estensione elimina la dashboard dedicata e poi la relativa risorsa se non è usata altrove. Lascia installato il catalogo per i display.

## Ordine personalizzato · 1.2

Nelle impostazioni della strategia HMH Automatica apri l'elenco desiderato, trascina le righe o usa le frecce e salva. L'ordine fa parte della configurazione della dashboard ed è condiviso tra i client. Il ripristino agisce sull'elenco selezionato. I badge sono separati dalle schede. Le nuove voci vengono aggiunte dopo quelle ordinate. Rimuovere una label elimina la relativa voce dalla vista anche se il suo ID resta nelle preferenze. Per spostare un dispositivo tra stanze usa le aree di HA. La griglia resta responsiva, senza coordinate fisse. Separa schede dello stesso gruppo solo se desideri ripetere l'intestazione.

Test logico con DOM simulato tramite node tests/order.mjs. Test browser opzionale con Playwright e Chromium tramite node tests/editor.cjs.

## Disponibilità · 1.3

Per la trasparenza serve Card Mod caricato come risorsa del frontend. Il modulo non lo installa. Le schede native e i badge associati a una singola entità con stato unavailable hanno opacità 72% e colori attenuati. La dicitura dello stato segue la lingua del frontend. Lo stato unknown e lo stato off mantengono lo stile abituale. Il grafico storico aggregato e l'agenda rimangono invariati. Un indicatore batteria senza valore disponibile passa temporaneamente a una scheda Tile. Alla riconnessione la strategia ripristina lo stile normale. L'ordine salvato continua a valere.

Per verificare le transizioni esegui node tests/availability.mjs. I test verificano le configurazioni prodotte senza simulare la resa grafica di Home Assistant.
