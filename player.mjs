// contract.ts
var KIT_EVENTS = [
  "ready",
  "start",
  "choice",
  "checkpoint",
  "win",
  "loss",
  "restart",
  "error",
  "pause",
  "resume"
];
var KIT_RULES_BYTES = 128 * 1024;
var KIT_LIMITS = {
  scriptBytes: 490 * 1024,
  sourceBytes: 3 * 1024 ** 2,
  sourceFiles: 64,
  assetBytes: 3 * 1024 ** 2,
  manifestBytes: 512 * 1024,
  guideBytes: 512 * 1024,
  assetSlots: 64,
  settings: 64,
  actions: 1024,
  replayMs: 20 * 60 * 1e3
};

// runtime-copy.ts
var copy = {
  en: {
    invalid: "Some game files or settings are missing or invalid. Check the saved version and rebuild.",
    large: "The game is too large for one file. Use smaller artwork or sounds and rebuild.",
    load: "Couldn\u2019t verify all game files. Check your connection and reload the page.",
    stopped: "The game stopped. Reopen it to try again. If you edited the game, check the last change.",
    progress: "Local saves",
    note: "Saves last until you close this game. Keep a copy before restoring. Restoring replaces these saves and restarts the game.",
    download: "Download saves",
    choose: "Choose a save file",
    restore: "Replace saves and restart",
    rejected: "This save file doesn\u2019t work with this game. Your saves are unchanged.",
    close: "Close",
    copy: "Select and copy your saves"
  },
  de: {
    invalid: "Spieldateien oder Einstellungen fehlen oder sind ung\xFCltig. Pr\xFCfe die gespeicherte Version und erstelle das Spiel erneut.",
    large: "Das Spiel ist zu gro\xDF f\xFCr eine einzelne Datei. Verkleinere Bilder oder T\xF6ne und erstelle das Spiel erneut.",
    load: "Nicht alle Spieldateien konnten \xFCberpr\xFCft werden. Pr\xFCfe die Verbindung und lade die Seite neu.",
    stopped: "Das Spiel wurde angehalten. \xD6ffne es erneut. Falls du es bearbeitet hast, pr\xFCfe die letzte \xC4nderung.",
    progress: "Lokale Spielst\xE4nde",
    note: "Die Spielst\xE4nde bleiben bis zum Schlie\xDFen erhalten. Sichere eine Kopie. Die Wiederherstellung ersetzt sie und startet das Spiel neu.",
    download: "Spielst\xE4nde herunterladen",
    choose: "Spielstanddatei ausw\xE4hlen",
    restore: "Spielst\xE4nde ersetzen und neu starten",
    rejected: "Diese Datei passt nicht zum Spiel. Deine Spielst\xE4nde bleiben erhalten.",
    close: "Schlie\xDFen",
    copy: "Spielst\xE4nde ausw\xE4hlen und kopieren"
  },
  es: {
    invalid: "Faltan archivos o ajustes del juego o no son v\xE1lidos. Revisa la versi\xF3n guardada y vuelve a generar el juego.",
    large: "El juego es demasiado grande para un solo archivo. Usa im\xE1genes o sonidos m\xE1s peque\xF1os y vuelve a generarlo.",
    load: "No se pudieron verificar todos los archivos. Comprueba la conexi\xF3n y vuelve a cargar la p\xE1gina.",
    stopped: "El juego se detuvo. Vuelve a abrirlo. Si lo editaste, revisa el \xFAltimo cambio.",
    progress: "Partidas locales",
    note: "Las partidas duran hasta que cierres el juego. Guarda una copia antes de restaurarlas. La restauraci\xF3n las sustituye y reinicia el juego.",
    download: "Descargar partidas",
    choose: "Elegir archivo de partidas",
    restore: "Sustituir partidas y reiniciar",
    rejected: "Este archivo no sirve para este juego. Tus partidas siguen intactas.",
    close: "Cerrar",
    copy: "Seleccionar y copiar partidas"
  },
  fr: {
    invalid: "Des fichiers ou r\xE9glages du jeu manquent ou sont incorrects. V\xE9rifiez la version enregistr\xE9e et recr\xE9ez le jeu.",
    large: "Le jeu est trop volumineux pour un seul fichier. R\xE9duisez la taille des images ou des sons et recr\xE9ez le jeu.",
    load: "Impossible de v\xE9rifier tous les fichiers du jeu. V\xE9rifiez votre connexion et rechargez la page.",
    stopped: "Le jeu s\u2019est arr\xEAt\xE9. Rouvrez-le pour r\xE9essayer. Si vous l\u2019avez modifi\xE9, v\xE9rifiez le dernier changement.",
    progress: "Sauvegardes locales",
    note: "Les sauvegardes sont conserv\xE9es jusqu\u2019\xE0 la fermeture du jeu. Gardez une copie. La restauration les remplace et relance le jeu.",
    download: "T\xE9l\xE9charger les sauvegardes",
    choose: "Choisir un fichier de sauvegarde",
    restore: "Remplacer les sauvegardes et relancer",
    rejected: "Ce fichier ne convient pas \xE0 ce jeu. Vos sauvegardes sont intactes.",
    close: "Fermer",
    copy: "S\xE9lectionner et copier les sauvegardes"
  },
  it: {
    invalid: "Alcuni file o impostazioni del gioco mancano o non sono validi. Controlla la versione salvata e ricrea il gioco.",
    large: "Il gioco \xE8 troppo grande per un solo file. Usa immagini o suoni pi\xF9 piccoli e ricrealo.",
    load: "Non \xE8 stato possibile verificare tutti i file del gioco. Controlla la connessione e ricarica la pagina.",
    stopped: "Il gioco si \xE8 interrotto. Riaprilo per riprovare. Se lo hai modificato, verifica l\u2019ultima modifica.",
    progress: "Salvataggi locali",
    note: "I salvataggi durano finch\xE9 il gioco resta aperto. Conservane una copia. Il ripristino li sostituisce e riavvia il gioco.",
    download: "Scarica salvataggi",
    choose: "Scegli un file di salvataggio",
    restore: "Sostituisci e riavvia",
    rejected: "Il file non \xE8 compatibile con il gioco. I salvataggi sono intatti.",
    close: "Chiudi",
    copy: "Seleziona e copia i salvataggi"
  },
  "pt-BR": {
    invalid: "H\xE1 arquivos ou configura\xE7\xF5es ausentes ou inv\xE1lidos. Confira a vers\xE3o salva e gere o jogo novamente.",
    large: "O jogo \xE9 grande demais para um s\xF3 arquivo. Use imagens ou sons menores e gere o jogo novamente.",
    load: "N\xE3o foi poss\xEDvel verificar todos os arquivos do jogo. Confira a conex\xE3o e recarregue a p\xE1gina.",
    stopped: "O jogo parou. Abra de novo para tentar mais uma vez. Se fez alguma edi\xE7\xE3o, confira a \xFAltima altera\xE7\xE3o.",
    progress: "Partidas locais",
    note: "As partidas ficam salvas at\xE9 voc\xEA fechar o jogo. Guarde uma c\xF3pia. A restaura\xE7\xE3o substitui as partidas e reinicia o jogo.",
    download: "Baixar partidas",
    choose: "Selecionar arquivo de partidas",
    restore: "Substituir partidas e reiniciar",
    rejected: "Este arquivo n\xE3o \xE9 compat\xEDvel com o jogo. Suas partidas continuam intactas.",
    close: "Fechar",
    copy: "Selecionar e copiar partidas"
  },
  nl: {
    invalid: "Er ontbreken spelbestanden of instellingen, of ze zijn ongeldig. Controleer de opgeslagen versie en bouw het spel opnieuw.",
    large: "Het spel is te groot voor \xE9\xE9n bestand. Gebruik kleinere afbeeldingen of geluiden en bouw het opnieuw.",
    load: "Niet alle spelbestanden konden worden geverifieerd. Controleer de verbinding en herlaad de pagina.",
    stopped: "Het spel is gestopt. Open het opnieuw. Heb je het spel bewerkt? Controleer dan de laatste wijziging.",
    progress: "Lokale spelstanden",
    note: "Spelstanden blijven bewaard totdat je het spel sluit. Bewaar een kopie. Bij herstel worden ze vervangen en start het spel opnieuw.",
    download: "Spelstanden downloaden",
    choose: "Bestand met spelstanden kiezen",
    restore: "Spelstanden vervangen en opnieuw starten",
    rejected: "Dit bestand past niet bij het spel. Je spelstanden zijn ongewijzigd.",
    close: "Sluiten",
    copy: "Spelstanden selecteren en kopi\xEBren"
  },
  pl: {
    invalid: "Brakuje plik\xF3w lub ustawie\u0144 gry albo s\u0105 one nieprawid\u0142owe. Sprawd\u017A zapisan\u0105 wersj\u0119 i ponownie zbuduj gr\u0119.",
    large: "Gra jest za du\u017Ca na jeden plik. U\u017Cyj mniejszych grafik lub d\u017Awi\u0119k\xF3w i ponownie zbuduj gr\u0119.",
    load: "Nie uda\u0142o si\u0119 zweryfikowa\u0107 wszystkich plik\xF3w gry. Sprawd\u017A po\u0142\u0105czenie i od\u015Bwie\u017C stron\u0119.",
    stopped: "Gra zosta\u0142a zatrzymana. Otw\xF3rz j\u0105 ponownie. Je\u015Bli gra by\u0142a edytowana, sprawd\u017A ostatni\u0105 zmian\u0119.",
    progress: "Zapisy lokalne",
    note: "Zapisy s\u0105 dost\u0119pne do zamkni\u0119cia gry. Zachowaj kopi\u0119. Przywr\xF3cenie zast\u0105pi zapisy i uruchomi gr\u0119 ponownie.",
    download: "Pobierz zapisy",
    choose: "Wybierz plik zapis\xF3w",
    restore: "Zast\u0105p zapisy i uruchom ponownie",
    rejected: "Ten plik nie pasuje do gry. Zapisy pozosta\u0142y bez zmian.",
    close: "Zamknij",
    copy: "Zaznacz i skopiuj zapisy"
  },
  tr: {
    invalid: "Baz\u0131 oyun dosyalar\u0131 veya ayarlar\u0131 eksik ya da ge\xE7ersiz. Kay\u0131tl\u0131 s\xFCr\xFCm\xFC kontrol edip oyunu yeniden olu\u015Fturun.",
    large: "Oyun tek dosya i\xE7in \xE7ok b\xFCy\xFCk. Daha k\xFC\xE7\xFCk g\xF6rseller veya sesler kullan\u0131p oyunu yeniden olu\u015Fturun.",
    load: "Baz\u0131 oyun dosyalar\u0131 do\u011Frulanamad\u0131. Ba\u011Flant\u0131n\u0131z\u0131 kontrol edip sayfay\u0131 yenileyin.",
    stopped: "Oyun durdu. Tekrar denemek i\xE7in yeniden a\xE7\u0131n. Oyunu d\xFCzenlediyseniz son de\u011Fi\u015Fikli\u011Fi kontrol edin.",
    progress: "Yerel kay\u0131tlar",
    note: "Kay\u0131tlar oyunu kapatana kadar saklan\u0131r. \xD6nce bir kopyas\u0131n\u0131 al\u0131n. Geri y\xFCkleme, kay\u0131tlar\u0131 de\u011Fi\u015Ftirir ve oyunu yeniden ba\u015Flat\u0131r.",
    download: "Kay\u0131tlar\u0131 indir",
    choose: "Bir kay\u0131t dosyas\u0131 se\xE7",
    restore: "Kay\u0131tlar\u0131 de\u011Fi\u015Ftir ve yeniden ba\u015Flat",
    rejected: "Bu dosya oyunla uyumlu de\u011Fil. Kay\u0131tlar\u0131n\u0131z de\u011Fi\u015Fmedi.",
    close: "Kapat",
    copy: "Kay\u0131tlar\u0131 se\xE7 ve kopyala"
  },
  ar: {
    invalid: "\u0628\u0639\u0636 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0644\u0639\u0628\u0629 \u0623\u0648 \u0625\u0639\u062F\u0627\u062F\u0627\u062A\u0647\u0627 \u0645\u0641\u0642\u0648\u062F\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629. \u0631\u0627\u062C\u0639 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0648\u0623\u0639\u062F \u0628\u0646\u0627\u0621 \u0627\u0644\u0644\u0639\u0628\u0629.",
    large: "\u062D\u062C\u0645 \u0627\u0644\u0644\u0639\u0628\u0629 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0633\u0639\u0629 \u0645\u0644\u0641 \u0648\u0627\u062D\u062F. \u0627\u0633\u062A\u062E\u062F\u0645 \u0635\u0648\u0631\u064B\u0627 \u0623\u0648 \u0623\u0635\u0648\u0627\u062A\u064B\u0627 \u0623\u0635\u063A\u0631 \u062B\u0645 \u0623\u0639\u062F \u0628\u0646\u0627\u0621 \u0627\u0644\u0644\u0639\u0628\u0629.",
    load: "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062C\u0645\u064A\u0639 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0644\u0639\u0628\u0629. \u062A\u062D\u0642\u0651\u0642 \u0645\u0646 \u0627\u062A\u0635\u0627\u0644\u0643 \u0648\u0623\u0639\u062F \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0635\u0641\u062D\u0629.",
    stopped: "\u062A\u0648\u0642\u0641\u062A \u0627\u0644\u0644\u0639\u0628\u0629. \u0627\u0641\u062A\u062D\u0647\u0627 \u0645\u062C\u062F\u062F\u064B\u0627 \u0644\u0644\u0645\u062D\u0627\u0648\u0644\u0629. \u0625\u0630\u0627 \u0639\u062F\u0651\u0644\u062A \u0627\u0644\u0644\u0639\u0628\u0629\u060C \u0641\u0631\u0627\u062C\u0639 \u0622\u062E\u0631 \u062A\u063A\u064A\u064A\u0631.",
    progress: "\u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0644\u064A",
    note: "\u064A\u0628\u0642\u0649 \u062A\u0642\u062F\u0651\u0645\u0643 \u0645\u062D\u0641\u0648\u0638\u064B\u0627 \u062D\u062A\u0649 \u062A\u063A\u0644\u0642 \u0627\u0644\u0644\u0639\u0628\u0629. \u0627\u062D\u062A\u0641\u0638 \u0628\u0646\u0633\u062E\u0629 \u0645\u0646\u0647. \u062A\u0633\u062A\u0628\u062F\u0644 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0641\u0638 \u0648\u062A\u0639\u064A\u062F \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0644\u0639\u0628\u0629.",
    download: "\u062A\u0646\u0632\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0641\u0638",
    choose: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0644\u0641 \u0627\u0644\u062D\u0641\u0638",
    restore: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0634\u063A\u064A\u0644",
    rejected: "\u0645\u0644\u0641 \u0627\u0644\u062D\u0641\u0638 \u0644\u0627 \u064A\u0646\u0627\u0633\u0628 \u0647\u0630\u0647 \u0627\u0644\u0644\u0639\u0628\u0629. \u0628\u0642\u064A\u062A \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0643\u0645\u0627 \u0647\u064A.",
    close: "\u0625\u063A\u0644\u0627\u0642",
    copy: "\u062A\u062D\u062F\u064A\u062F \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0641\u0638 \u0648\u0646\u0633\u062E\u0647\u0627"
  },
  id: {
    invalid: "Sebagian berkas atau pengaturan gim hilang atau tidak valid. Periksa versi tersimpan dan buat ulang gim.",
    large: "Gim terlalu besar untuk satu berkas. Gunakan gambar atau suara yang lebih kecil dan buat ulang gim.",
    load: "Sebagian berkas gim gagal diverifikasi. Periksa koneksi dan muat ulang halaman.",
    stopped: "Gim berhenti. Buka kembali untuk mencoba lagi. Jika gim disunting, periksa perubahan terakhir.",
    progress: "Progres lokal",
    note: "Progres tersimpan hingga gim ditutup. Simpan salinannya. Pemulihan akan mengganti progres dan memulai ulang gim.",
    download: "Unduh progres",
    choose: "Pilih berkas progres",
    restore: "Ganti progres dan mulai ulang",
    rejected: "Berkas tidak cocok dengan gim ini. Progres Anda tetap utuh.",
    close: "Tutup",
    copy: "Pilih dan salin progres"
  },
  ja: {
    invalid: "\u30B2\u30FC\u30E0\u306E\u30D5\u30A1\u30A4\u30EB\u3084\u8A2D\u5B9A\u306B\u4E0D\u8DB3\u307E\u305F\u306F\u8AA4\u308A\u304C\u3042\u308A\u307E\u3059\u3002\u4FDD\u5B58\u3057\u305F\u30D0\u30FC\u30B8\u30E7\u30F3\u3092\u78BA\u8A8D\u3057\u3066\u518D\u30D3\u30EB\u30C9\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    large: "\u30B2\u30FC\u30E0\u306E\u30B5\u30A4\u30BA\u304C\u5927\u304D\u3059\u304E\u3066 1 \u30D5\u30A1\u30A4\u30EB\u306B\u53CE\u307E\u308A\u307E\u305B\u3093\u3002\u753B\u50CF\u3084\u97F3\u58F0\u3092\u5C0F\u3055\u304F\u3057\u3066\u518D\u30D3\u30EB\u30C9\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    load: "\u4E00\u90E8\u306E\u30B2\u30FC\u30E0\u30D5\u30A1\u30A4\u30EB\u3092\u78BA\u8A8D\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u63A5\u7D9A\u3092\u78BA\u8A8D\u3057\u3066\u30DA\u30FC\u30B8\u3092\u518D\u8AAD\u307F\u8FBC\u307F\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    stopped: "\u30B2\u30FC\u30E0\u304C\u505C\u6B62\u3057\u307E\u3057\u305F\u3002\u958B\u304D\u76F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u7DE8\u96C6\u3057\u305F\u5834\u5408\u306F\u6700\u5F8C\u306E\u5909\u66F4\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
    progress: "\u30ED\u30FC\u30AB\u30EB\u30BB\u30FC\u30D6",
    note: "\u30B2\u30FC\u30E0\u3092\u9589\u3058\u308B\u3068\u30BB\u30FC\u30D6\u30C7\u30FC\u30BF\u306F\u6D88\u3048\u307E\u3059\u3002\u5148\u306B\u30B3\u30D4\u30FC\u3092\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u5FA9\u5143\u3059\u308B\u3068\u30C7\u30FC\u30BF\u304C\u7F6E\u304D\u63DB\u308F\u308A\u3001\u30B2\u30FC\u30E0\u304C\u518D\u8D77\u52D5\u3057\u307E\u3059\u3002",
    download: "\u30BB\u30FC\u30D6\u30C7\u30FC\u30BF\u3092\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9",
    choose: "\u30BB\u30FC\u30D6\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E",
    restore: "\u7F6E\u304D\u63DB\u3048\u3066\u518D\u8D77\u52D5",
    rejected: "\u3053\u306E\u30B2\u30FC\u30E0\u3067\u306F\u4F7F\u3048\u306A\u3044\u30D5\u30A1\u30A4\u30EB\u3067\u3059\u3002\u30BB\u30FC\u30D6\u30C7\u30FC\u30BF\u306F\u5909\u66F4\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002",
    close: "\u9589\u3058\u308B",
    copy: "\u30BB\u30FC\u30D6\u30C7\u30FC\u30BF\u3092\u9078\u629E\u3057\u3066\u30B3\u30D4\u30FC"
  },
  ko: {
    invalid: "\uAC8C\uC784 \uD30C\uC77C\uC774\uB098 \uC124\uC815\uC774 \uB204\uB77D\uB418\uC5C8\uAC70\uB098 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC800\uC7A5\uD55C \uBC84\uC804\uC744 \uD655\uC778\uD558\uACE0 \uB2E4\uC2DC \uBE4C\uB4DC\uD558\uC138\uC694.",
    large: "\uAC8C\uC784\uC744 \uD30C\uC77C \uD558\uB098\uC5D0 \uB2F4\uAE30\uC5D0\uB294 \uB108\uBB34 \uD07D\uB2C8\uB2E4. \uC774\uBBF8\uC9C0\uB098 \uC18C\uB9AC \uD30C\uC77C\uC758 \uD06C\uAE30\uB97C \uC904\uC5EC \uB2E4\uC2DC \uBE4C\uB4DC\uD558\uC138\uC694.",
    load: "\uC77C\uBD80 \uAC8C\uC784 \uD30C\uC77C\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC5F0\uACB0\uC744 \uD655\uC778\uD558\uACE0 \uD398\uC774\uC9C0\uB97C \uC0C8\uB85C\uACE0\uCE68\uD558\uC138\uC694.",
    stopped: "\uAC8C\uC784\uC774 \uC911\uC9C0\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC5F4\uC5B4 \uBCF4\uC138\uC694. \uAC8C\uC784\uC744 \uD3B8\uC9D1\uD588\uB2E4\uBA74 \uB9C8\uC9C0\uB9C9 \uBCC0\uACBD \uC0AC\uD56D\uC744 \uD655\uC778\uD558\uC138\uC694.",
    progress: "\uB85C\uCEEC \uC800\uC7A5",
    note: "\uAC8C\uC784\uC744 \uB2EB\uC73C\uBA74 \uC800\uC7A5 \uB370\uC774\uD130\uAC00 \uC0AC\uB77C\uC9D1\uB2C8\uB2E4. \uBA3C\uC800 \uC0AC\uBCF8\uC744 \uBCF4\uAD00\uD558\uC138\uC694. \uBCF5\uC6D0\uD558\uBA74 \uC800\uC7A5 \uB370\uC774\uD130\uB97C \uAD50\uCCB4\uD558\uACE0 \uAC8C\uC784\uC744 \uB2E4\uC2DC \uC2DC\uC791\uD569\uB2C8\uB2E4.",
    download: "\uC800\uC7A5 \uB370\uC774\uD130 \uB2E4\uC6B4\uB85C\uB4DC",
    choose: "\uC800\uC7A5 \uD30C\uC77C \uC120\uD0DD",
    restore: "\uAD50\uCCB4 \uD6C4 \uB2E4\uC2DC \uC2DC\uC791",
    rejected: "\uC774 \uAC8C\uC784\uC5D0 \uB9DE\uC9C0 \uC54A\uB294 \uD30C\uC77C\uC785\uB2C8\uB2E4. \uC800\uC7A5 \uB370\uC774\uD130\uB294 \uADF8\uB300\uB85C \uC720\uC9C0\uB429\uB2C8\uB2E4.",
    close: "\uB2EB\uAE30",
    copy: "\uC800\uC7A5 \uB370\uC774\uD130 \uC120\uD0DD \uBC0F \uBCF5\uC0AC"
  },
  th: {
    invalid: "\u0E44\u0E1F\u0E25\u0E4C\u0E2B\u0E23\u0E37\u0E2D\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E1A\u0E32\u0E07\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E02\u0E32\u0E14\u0E2B\u0E32\u0E22\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E0A\u0E31\u0E19\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E40\u0E01\u0E21\u0E43\u0E2B\u0E21\u0E48",
    large: "\u0E40\u0E01\u0E21\u0E21\u0E35\u0E02\u0E19\u0E32\u0E14\u0E43\u0E2B\u0E0D\u0E48\u0E40\u0E01\u0E34\u0E19\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E23\u0E27\u0E21\u0E40\u0E1B\u0E47\u0E19\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E14\u0E35\u0E22\u0E27 \u0E25\u0E14\u0E02\u0E19\u0E32\u0E14\u0E20\u0E32\u0E1E\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E40\u0E01\u0E21\u0E43\u0E2B\u0E21\u0E48",
    load: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E44\u0E1F\u0E25\u0E4C\u0E40\u0E01\u0E21\u0E44\u0E14\u0E49\u0E44\u0E21\u0E48\u0E04\u0E23\u0E1A \u0E42\u0E1B\u0E23\u0E14\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E01\u0E32\u0E23\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27\u0E42\u0E2B\u0E25\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E43\u0E2B\u0E21\u0E48",
    stopped: "\u0E40\u0E01\u0E21\u0E2B\u0E22\u0E38\u0E14\u0E17\u0E33\u0E07\u0E32\u0E19 \u0E40\u0E1B\u0E34\u0E14\u0E40\u0E01\u0E21\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07 \u0E2B\u0E32\u0E01\u0E41\u0E01\u0E49\u0E44\u0E02\u0E40\u0E01\u0E21\u0E44\u0E27\u0E49 \u0E43\u0E2B\u0E49\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14",
    progress: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E19\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07",
    note: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E30\u0E2D\u0E22\u0E39\u0E48\u0E08\u0E19\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E1B\u0E34\u0E14\u0E40\u0E01\u0E21 \u0E42\u0E1B\u0E23\u0E14\u0E40\u0E01\u0E47\u0E1A\u0E2A\u0E33\u0E40\u0E19\u0E32\u0E44\u0E27\u0E49\u0E01\u0E48\u0E2D\u0E19 \u0E01\u0E32\u0E23\u0E01\u0E39\u0E49\u0E04\u0E37\u0E19\u0E08\u0E30\u0E41\u0E17\u0E19\u0E17\u0E35\u0E48\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E41\u0E25\u0E30\u0E40\u0E23\u0E34\u0E48\u0E21\u0E40\u0E01\u0E21\u0E43\u0E2B\u0E21\u0E48",
    download: "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25",
    choose: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E1F\u0E25\u0E4C\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01",
    restore: "\u0E41\u0E17\u0E19\u0E17\u0E35\u0E48\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E41\u0E25\u0E49\u0E27\u0E40\u0E23\u0E34\u0E48\u0E21\u0E40\u0E01\u0E21\u0E43\u0E2B\u0E21\u0E48",
    rejected: "\u0E43\u0E0A\u0E49\u0E44\u0E1F\u0E25\u0E4C\u0E19\u0E35\u0E49\u0E01\u0E31\u0E1A\u0E40\u0E01\u0E21\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E14\u0E34\u0E21\u0E22\u0E31\u0E07\u0E04\u0E07\u0E2D\u0E22\u0E39\u0E48",
    close: "\u0E1B\u0E34\u0E14",
    copy: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01"
  },
  vi: {
    invalid: "M\u1ED9t s\u1ED1 t\u1EC7p ho\u1EB7c c\xE0i \u0111\u1EB7t tr\xF2 ch\u01A1i b\u1ECB thi\u1EBFu hay kh\xF4ng h\u1EE3p l\u1EC7. Ki\u1EC3m tra phi\xEAn b\u1EA3n \u0111\xE3 l\u01B0u v\xE0 t\u1EA1o l\u1EA1i tr\xF2 ch\u01A1i.",
    large: "Tr\xF2 ch\u01A1i qu\xE1 l\u1EDBn \u0111\u1EC3 l\u01B0u trong m\u1ED9t t\u1EC7p. H\xE3y d\xF9ng h\xECnh \u1EA3nh ho\u1EB7c \xE2m thanh nh\u1ECF h\u01A1n r\u1ED3i t\u1EA1o l\u1EA1i.",
    load: "Kh\xF4ng th\u1EC3 x\xE1c minh t\u1EA5t c\u1EA3 t\u1EC7p tr\xF2 ch\u01A1i. Ki\u1EC3m tra k\u1EBFt n\u1ED1i v\xE0 t\u1EA3i l\u1EA1i trang.",
    stopped: "Tr\xF2 ch\u01A1i \u0111\xE3 d\u1EEBng. H\xE3y m\u1EDF l\u1EA1i \u0111\u1EC3 th\u1EED ti\u1EBFp. N\u1EBFu b\u1EA1n \u0111\xE3 ch\u1EC9nh s\u1EEDa, h\xE3y ki\u1EC3m tra thay \u0111\u1ED5i g\u1EA7n nh\u1EA5t.",
    progress: "B\u1EA3n l\u01B0u c\u1EE5c b\u1ED9",
    note: "B\u1EA3n l\u01B0u s\u1EBD m\u1EA5t khi \u0111\xF3ng tr\xF2 ch\u01A1i. H\xE3y gi\u1EEF m\u1ED9t b\u1EA3n sao. Kh\xF4i ph\u1EE5c s\u1EBD thay th\u1EBF b\u1EA3n l\u01B0u v\xE0 kh\u1EDFi \u0111\u1ED9ng l\u1EA1i tr\xF2 ch\u01A1i.",
    download: "T\u1EA3i b\u1EA3n l\u01B0u",
    choose: "Ch\u1ECDn t\u1EC7p l\u01B0u",
    restore: "Thay th\u1EBF v\xE0 kh\u1EDFi \u0111\u1ED9ng l\u1EA1i",
    rejected: "T\u1EC7p n\xE0y kh\xF4ng ph\xF9 h\u1EE3p v\u1EDBi tr\xF2 ch\u01A1i. B\u1EA3n l\u01B0u c\u1EE7a b\u1EA1n v\u1EABn nguy\xEAn v\u1EB9n.",
    close: "\u0110\xF3ng",
    copy: "Ch\u1ECDn v\xE0 sao ch\xE9p b\u1EA3n l\u01B0u"
  },
  "zh-TW": {
    invalid: "\u90E8\u5206\u904A\u6232\u6A94\u6848\u6216\u8A2D\u5B9A\u907A\u5931\u6216\u7121\u6548\u3002\u8ACB\u6AA2\u67E5\u5DF2\u5132\u5B58\u7684\u7248\u672C\u5F8C\u91CD\u65B0\u5EFA\u7F6E\u3002",
    large: "\u904A\u6232\u592A\u5927\uFF0C\u7121\u6CD5\u5B58\u6210\u55AE\u4E00\u6A94\u6848\u3002\u8ACB\u7E2E\u5C0F\u5716\u7247\u6216\u97F3\u6548\u6A94\u5F8C\u91CD\u65B0\u5EFA\u7F6E\u3002",
    load: "\u7121\u6CD5\u9A57\u8B49\u6240\u6709\u904A\u6232\u6A94\u6848\u3002\u8ACB\u6AA2\u67E5\u9023\u7DDA\u5F8C\u91CD\u65B0\u8F09\u5165\u9801\u9762\u3002",
    stopped: "\u904A\u6232\u5DF2\u505C\u6B62\u3002\u8ACB\u91CD\u65B0\u958B\u555F\u904A\u6232\u3002\u82E5\u66FE\u7DE8\u8F2F\u904A\u6232\uFF0C\u8ACB\u6AA2\u67E5\u4E0A\u6B21\u7684\u8B8A\u66F4\u3002",
    progress: "\u672C\u6A5F\u5B58\u6A94",
    note: "\u904A\u6232\u95DC\u9589\u5F8C\u5B58\u6A94\u5C31\u6703\u6D88\u5931\u3002\u8ACB\u5148\u4FDD\u7559\u5099\u4EFD\u3002\u9084\u539F\u6703\u53D6\u4EE3\u672C\u6A5F\u5B58\u6A94\u4E26\u91CD\u65B0\u555F\u52D5\u904A\u6232\u3002",
    download: "\u4E0B\u8F09\u5B58\u6A94",
    choose: "\u9078\u64C7\u5B58\u6A94",
    restore: "\u53D6\u4EE3\u5B58\u6A94\u4E26\u91CD\u65B0\u555F\u52D5",
    rejected: "\u9019\u500B\u6A94\u6848\u4E0D\u9069\u7528\u65BC\u672C\u904A\u6232\u3002\u539F\u672C\u7684\u5B58\u6A94\u4ECD\u7136\u4FDD\u7559\u3002",
    close: "\u95DC\u9589",
    copy: "\u9078\u53D6\u4E26\u8907\u88FD\u5B58\u6A94"
  }
};
function runtimeCopy(locale) {
  return copy[locale];
}

// runtime-events.ts
var EVENT_TYPE = "genflick.kit.event.v1";
var encoder = new TextEncoder();
var diagnosticLimits = { fields: 32, depth: 4, nodes: 128, bytes: 4096, perSecond: 48 };

// saves.ts
var SAVE_PORT = "genflick.kit.saves.v1";
var MAX_PROGRESS_FILE_BYTES = 300 * 1024;
var MAX_PROGRESS_SLOTS = 8;
var MAX_VALUE_BYTES = 32 * 1024;

// runtime-progress.ts
var progressSource = String.raw`
const saveChannel = ${JSON.stringify(SAVE_PORT)};
const maxFile = ${MAX_PROGRESS_FILE_BYTES}, maxSlots = ${MAX_PROGRESS_SLOTS};
const saveFormat = "genflick.kit.progress";
const plain = value => value && typeof value === "object" &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const reserved = key => key === "__proto__" || key === "constructor" || key === "prototype";
const validSlot = slot => typeof slot === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,47}$/.test(slot) && !reserved(slot);
const dataText = text => !text.includes("\0") && !/[\ud800-\udfff]/u.test(text);

// Bound work on a structured clone before serialization. Reject accessors,
// cycles, aliases, sparse arrays, invalid Unicode and lossy JSON types.
function snapshot(value, detail = false) {
  const bytes = detail ? limits.bytes : 32768;
  const seen = new WeakSet();
  let remaining = bytes, nodes = detail ? limits.nodes : bytes;
  function visit(item, depth) {
    if (--nodes < 0 || --remaining < 0 || depth > (detail ? limits.depth : 24)) return false;
    if (item === null || typeof item === "boolean") return true;
    if (typeof item === "number") return Number.isFinite(item);
    if (typeof item === "string") return (remaining -= item.length) >= 0 && dataText(item);
    if (typeof item !== "object" || seen.has(item) || Object.hasOwn(item, "toJSON")) return false;
    seen.add(item);
    const array = Array.isArray(item);
    if (array ? item.length > remaining : !plain(item)) return false;
    let count = 0;
    for (const key in item) {
      if (!Object.hasOwn(item, key)) continue;
      if ((remaining -= array ? 0 : key.length) < 0 || reserved(key) || !dataText(key)) return false;
      if (array && key !== String(count)) return false;
      if (detail && !array && (!/^[a-zA-Z][\w.-]{0,63}$/.test(key) || Object.hasOwn(Object.prototype, key))) return false;
      if (++count > (detail ? limits.fields : bytes)) return false;
      const property = Object.getOwnPropertyDescriptor(item, key);
      if (!property || !("value" in property) || !visit(property.value, depth + 1)) return false;
    }
    return !array || count === item.length;
  }
  try {
    if (value === null || !visit(value, 0)) return null;
    const json = JSON.stringify(value);
    return encoder.encode(json).length <= bytes ? JSON.parse(json) : null;
  } catch { return null; }
}

function portable(text) {
  if (text.length > maxFile || encoder.encode(text).length > maxFile) return null;
  let file;
  try { file = JSON.parse(text); } catch { return null; }
  if (!plain(file) || Object.keys(file).length !== 4 || file.format !== saveFormat || file.kitId !== kitId) return null;
  const rows = file.version === 2 ? file.slots : file.version === 1 && plain(file.slots)
    ? Object.entries(file.slots).map(([slot, value]) => ({slot, value})) : null;
  if (!Array.isArray(rows) || !rows.length || rows.length > maxSlots) return null;
  const result = new Map();
  for (const row of rows) {
    if (!plain(row) || Object.keys(row).length !== 2 || !validSlot(row.slot) || result.has(row.slot)) return null;
    const copy = snapshot(row.value);
    if (copy === null) return null;
    result.set(row.slot, copy);
  }
  return result;
}

// The top-level local file can offer a download. An unhosted sandbox cannot
// assume download or clipboard permission, so it also offers selectable JSON.
function localProgress(restart, pause, downloadable) {
  let values = new Map(), candidate = null;
  const loaded = new Set();
  let serial = 0, mounted = false;
  const launcher = element("button", labels.progress);
  launcher.className = "gf-progress";
  launcher.setAttribute("aria-haspopup", "dialog");
  const dialog = element("dialog");
  dialog.className = "gf-saves";
  dialog.setAttribute("aria-labelledby", "gf-progress-heading");
  dialog.setAttribute("aria-describedby", "gf-progress-note");
  const heading = element("h2", labels.progress);
  heading.id = "gf-progress-heading";
  const note = element("p", labels.note);
  note.id = "gf-progress-note";
  const close = element("button", labels.close);
  close.onclick = () => dialog.close();
  const download = element("a", labels.download);
  download.download = kitId + "-progress.json";
  const exportText = element("label", labels.copy);
  const copy = element("textarea");
  copy.readOnly = true;
  copy.dir = "ltr";
  copy.onfocus = () => copy.select();
  exportText.append(copy);
  const choose = element("label", labels.choose);
  choose.className = "gf-choose";
  const input = element("input");
  input.type = "file";
  input.accept = ".json,application/json";
  choose.append(input);
  const filename = element("p");
  filename.dir = "auto";
  filename.setAttribute("role", "status");
  const feedback = element("p");
  feedback.setAttribute("role", "alert");
  const restore = element("button", labels.restore);
  restore.disabled = true;
  dialog.append(heading, close, note, download, exportText, choose, filename, feedback, restore);
  for (const control of [launcher, dialog]) {
    for (const type of ["keydown","keyup","pointerdown","pointerup","click"]) {
      control.addEventListener(type, event => event.stopPropagation());
    }
  }
  function release() {
    download.removeAttribute("href");
    copy.value = "";
  }
  function refresh() {
    release();
    download.hidden = !downloadable || !values.size;
    exportText.hidden = downloadable || !values.size;
    if (!values.size) return;
    const slots = Array.from(values, ([slot, value]) => ({slot, value}));
    const text = JSON.stringify({format: saveFormat, version: 2, kitId, slots});
    if (downloadable) {
      download.href = "data:application/json;charset=utf-8," + encodeURIComponent(text);
    } else copy.value = text;
  }
  function clear() {
    serial++;
    candidate = null;
    filename.textContent = "";
    feedback.textContent = "";
    restore.disabled = true;
  }
  input.onchange = async () => {
    clear();
    const file = input.files[0], request = serial;
    if (!file) return;
    let slots = null;
    try {
      if (file.size <= maxFile) slots = portable(await file.text());
    } catch { slots = null; }
    if (serial !== request || !dialog.open) return;
    if (!slots) { feedback.textContent = labels.rejected; input.value = ""; return; }
    candidate = slots;
    filename.textContent = file.name;
    restore.disabled = false;
  };
  restore.onclick = () => {
    if (!candidate || !dialog.open) return;
    values = candidate;
    loaded.clear();
    dialog.close();
    restart();
  };
  launcher.onclick = () => {
    clear();
    input.value = "";
    refresh();
    dialog.showModal();
    close.focus({preventScroll:true});
    pause(true);
  };
  dialog.onclose = () => { clear(); release(); pause(false); };
  function request(command, slot, value) {
    if (!validSlot(slot)) return {ok:false};
    if (!mounted) {
      document.body.append(launcher, dialog);
      document.body.classList.add("gf-toolbar");
      mounted = true;
    }
    if (command === "load") {
      if (values.has(slot)) loaded.add(slot);
      return {ok:true, value:values.has(slot) ? snapshot(values.get(slot)) : null};
    }
    if (command !== "save" || (values.has(slot) ? !loaded.has(slot) : values.size >= maxSlots)) return {ok:false};
    const checked = snapshot(value);
    if (checked === null) return {ok:false};
    loaded.add(slot);
    values.set(slot, checked);
    if (dialog.open) refresh();
    return {ok:true};
  }
  function dispose() {
    clear();
    release();
    launcher.remove();
    dialog.remove();
    document.body.classList.remove("gf-toolbar");
  }
  return {request, dispose};
}

// In a standalone file, keep both imported state and file permissions OUTSIDE
// the opaque game. An import starts a fresh document with a fresh port.
function standalone() {
  const source = "<!doctype html>" + document.documentElement.outerHTML;
  const frame = element("iframe");
  frame.title = document.title;
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("referrerpolicy", "no-referrer");
  frame.setAttribute("allow", "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; display-capture 'none'; clipboard-read 'none'; clipboard-write 'none'");
  let port = null;
  const progress = localProgress(restart, paused => port?.postMessage({type:"pause", paused}), true);
  function restart() {
    port?.close();
    port = null;
    frame.srcdoc = source;
    // Return keyboard input to the game during the restore gesture, before
    // the new opaque document starts. It cannot focus itself on navigation.
    if (frame.isConnected && document.hasFocus()) frame.focus({preventScroll:true});
  }
  function connect(event) {
    if (port || event.source !== frame.contentWindow || event.origin !== "null" ||
        event.data?.type !== saveChannel || event.data.kitId !== kitId || event.ports.length !== 1) return;
    const connected = port = event.ports[0];
    let last = 0, count = 0, since = performance.now();
    connected.onmessage = ({data}) => {
      if (connected !== port || !data || !Number.isSafeInteger(data.id) || data.id <= last ||
          (data.type !== "save" && data.type !== "load")) return;
      const now = performance.now();
      if (now - since >= 60000) { since = now; count = 0; }
      if (++count > 120) {
        connected.postMessage({type:"revoked"});
        connected.close();
        return;
      }
      last = data.id;
      const result = progress.request(data.type, data.slot, data.value);
      connected.postMessage({type:"result", id:last, ...result});
    };
    connected.postMessage({type:"ready", mode:"guest"});
  }
  addEventListener("message", connect);
  addEventListener("pagehide", event => {
    if (event.persisted) return;
    removeEventListener("message", connect);
    port?.close();
    progress.dispose();
  });
  frame.onload = () => {
    if (document.hasFocus() && document.activeElement === document.body) frame.focus({preventScroll:true});
  };
  restart();
  document.body.replaceChildren(frame);
}

function connectProgress(restart, pause) {
  const pending = new Map();
  let state = "opening", sequence = 0, inflight = 0;
  let port, handshake, opened, local;
  const settled = new Promise(resolve => { opened = resolve; });
  function close() {
    if (state === "closed") return;
    state = "closed";
    clearTimeout(handshake);
    port?.close();
    local?.dispose();
    opened();
    for (const finish of pending.values()) finish(null);
    pause(false);
  }
  function fallback() {
    if (state !== "opening") return;
    port?.close();
    state = "local";
    opened();
  }
  function receive({data}) {
    if (!data || state === "closed" || state === "local") return;
    if (data.type === "revoked") { close(); return; }
    if (state === "opening" && data.type === "ready" && (data.mode === "cloud" || data.mode === "guest")) {
      clearTimeout(handshake);
      state = data.mode;
      opened();
    } else if ((state === "guest" || state === "cloud") && data.type === "pause" && typeof data.paused === "boolean") {
      pause(data.paused);
    } else if (data.type === "result" && Number.isSafeInteger(data.id)) pending.get(data.id)?.(data);
  }
  if (parent !== window && typeof MessageChannel === "function") {
    try {
      const channel = new MessageChannel();
      port = channel.port1;
      port.onmessage = receive;
      port.onmessageerror = close;
      handshake = setTimeout(fallback, 1500);
      parent.postMessage({type:saveChannel, kitId}, "*", [channel.port2]);
    } catch { fallback(); }
  } else fallback();
  async function request(type, slot, input) {
    const failed = type === "load" ? null : false;
    if (!validSlot(slot) || inflight >= maxSlots || state === "closed") return failed;
    const value = type === "save" ? snapshot(input) : undefined;
    if (value === null) return failed;
    inflight++;
    try {
      await settled;
      if (state === "closed") return failed;
      if (state === "local") {
        if (!local) local = localProgress(restart, pause, false);
        const result = local.request(type, slot, value);
        return type === "load" ? result.value ?? null : result.ok;
      }
      const id = ++sequence;
      return await new Promise(resolve => {
        function finish(reply) {
          clearTimeout(timer);
          pending.delete(id);
          resolve(reply?.ok !== true ? failed : type === "save" ? true : snapshot(reply.value));
        }
        const timer = setTimeout(() => finish(null), 15000);
        pending.set(id, finish);
        try { port.postMessage(type === "save" ? {type, id, slot, value} : {type, id, slot}); }
        catch { finish(null); }
      });
    } finally { inflight--; }
  }
  return {
    load: slot => request("load", slot),
    save: (slot, value) => request("save", slot, value),
    close
  };
}
`;

// runtime-document.ts
var styles = String.raw`
:root{color-scheme:dark;background:#090e19;color:#f8faff;font:100%/1.45 system-ui,sans-serif}
html,body,#genflick-kit-root,body>iframe{width:100%;height:100%;border:0;margin:0;display:block}
html,body{overflow:hidden;overscroll-behavior:none}
#genflick-kit-root{position:relative;isolation:isolate;overflow:hidden}
#genflick-kit-root[inert] *{animation-play-state:paused!important}
.gf-failure{box-sizing:border-box;display:grid;align-content:safe center;height:100%;overflow:auto;max-width:38rem;margin:auto;padding:1.5rem;overflow-wrap:anywhere}
.gf-saves,.gf-progress,.gf-saves *{box-sizing:border-box;font-family:system-ui,sans-serif}
.gf-progress,.gf-saves button,.gf-saves a,.gf-choose,.gf-saves textarea{display:block;max-width:100%;padding:.55rem .8rem;min-height:44px;border-radius:.75rem;border:1px solid #72889b;background:#122436;color:#fbfbff;font-size:1rem;line-height:1.35;cursor:pointer;overflow-wrap:anywhere;text-align:start}
.gf-saves [hidden],.gf-saves p:empty{display:none}
.gf-toolbar{display:grid;grid-template-rows:minmax(0,1fr) auto;padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box}
.gf-toolbar>.gf-progress{justify-self:end;max-width:100%;border-color:transparent;background:none;font-size:.9rem}
.gf-toolbar>#genflick-kit-root,.gf-toolbar>iframe{min-height:0}
.gf-toolbar>.gf-progress:focus-visible{outline-offset:-3px}
.gf-saves{color:#f4f8fa;background:#101b2b;border:1px solid #62829c;border-radius:1rem;max-width:min(31rem,95vw);max-height:92vh;max-height:92dvh;overflow:auto;padding:1.25rem;overflow-wrap:anywhere}
.gf-saves::backdrop{background:#020711c9}
.gf-saves h2{font-size:1.25rem;margin:0}
.gf-saves[open]{display:grid;grid-template-columns:1fr auto;align-items:center;gap:.9rem}
.gf-saves>*:nth-child(n+3){grid-column:1/-1;margin:0}
.gf-saves a,.gf-saves button:last-child:enabled{color:#092324;background:#83e6da;border-color:#83e6da;font-weight:650}
.gf-choose{position:relative}
.gf-choose input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.gf-saves textarea{width:100%;margin-top:.3rem;resize:vertical;min-height:6rem;cursor:text;font:1rem monospace;user-select:all}
.gf-saves button:disabled{cursor:default;color:#abbaca}
.gf-saves [role=alert]{color:#ffc293}
.gf-saves :focus-visible,.gf-choose:focus-within,.gf-progress:focus-visible{outline:3px solid #fbe390;outline-offset:2px}
@media(prefers-reduced-motion:reduce){html:focus-within,#genflick-kit-root *{scroll-behavior:auto!important}}
`;
var player = String.raw`
const root = document.getElementById("genflick-kit-root");
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
const kitId = bundle.kitId;
const encoder = new TextEncoder();
${progressSource}

// The hosted SDK is inserted before this document. A top-level downloaded
// file (including file:// with a null origin) always supplies its own sandbox.
// Never execute edited scripts in a document with a real security origin.
if (self.origin !== "null" || (window === parent && !window.GenflickGame)) {
  standalone();
  return;
}
const strict = element("meta");
strict.httpEquiv = "Content-Security-Policy";
strict.content = "frame-src 'none'";
document.head.append(strict);

const kit = globalThis.GenflickKit = {components:{}, mount:null};
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const session = new AbortController();
const listen = {signal:session.signal};
let generation = 0, finished = false, cleanup, active;
let playerPaused = false, menu = false, cached = false, suspended = document.hidden;
let ready = false, observedInput = false, focusBeforePause;
let marker = "startup", modulePath = "";
let count = 0, since = performance.now();

function report(event, data = {}, input = false) {
  if (finished || !(input ? event === "first_input" : events.includes(event))) return;
  const now = performance.now();
  if (now - since >= 1000) { count = 0; since = now; }
  if (++count > limits.perSecond || !plain(data)) return;
  const detail = snapshot(data, true);
  if (!detail) return;
  const message = {type:eventType, event, detail};
  if (encoder.encode(JSON.stringify(message)).length > limits.bytes) return;
  if (event === "ready") ready = true;
  if (event === "pause") playerPaused = true;
  if (event === "resume" || event === "start" || event === "restart") playerPaused = false;
  if (parent !== window) parent.postMessage(message, "*");
  window.dispatchEvent(new CustomEvent("genflickkitevent", {detail:message}));
}
// This signal carries no keys, coordinates, element text or pointer identity.
// A game decision and the first physical interaction are separate observations.
function interaction(event) {
  if (!event.isTrusted || !ready || observedInput || suspended || playerPaused || finished) return;
  if (event.type === "pointerdown") {
    if (!event.isPrimary || event.button !== 0 || !root.contains(event.target)) return;
  } else if (event.repeat || event.isComposing || event.metaKey || event.altKey || event.ctrlKey ||
      ["Tab", "Shift", "Alt", "Control", "Meta"].includes(event.key) ||
      (!root.contains(event.target) && event.target !== document.body && event.target !== document.documentElement)) return;
  observedInput = true;
  report("first_input", {}, true);
}
// ui-foundation-ignore: render engine (first trusted input within the standalone game surface)
root.addEventListener("pointerdown", interaction, {capture:true, signal:session.signal});
addEventListener("keydown", interaction, {capture:true, signal:session.signal});

// Host suspension is independent of the game's own pause screen. In particular,
// opening and closing a save dialog must not resume a user-paused match.
const schedule = window.requestAnimationFrame.bind(window);
const cancel = window.cancelAnimationFrame.bind(window);
const frames = new Map();
let sequence = 0;
function enqueue(id, frame) {
  frame.handle = schedule(now => {
    if (suspended || finished) return;
    frames.delete(id);
    frame.draw(now);
  });
}
window.requestAnimationFrame = draw => {
  const id = ++sequence, frame = {draw, handle:0};
  if (finished) return id;
  frames.set(id, frame);
  if (!suspended) enqueue(id, frame);
  return id;
};
window.cancelAnimationFrame = id => {
  const frame = frames.get(id);
  if (frame) cancel(frame.handle);
  frames.delete(id);
};
function syncPause() {
  const paused = document.hidden || cached || menu;
  if (suspended === paused || finished) return;
  suspended = paused;
  if (paused) focusBeforePause = root.contains(document.activeElement) ? document.activeElement : null;
  root.inert = paused;
  for (const [id, frame] of frames) {
    if (paused) cancel(frame.handle);
    else enqueue(id, frame);
  }
  window.dispatchEvent(new CustomEvent("genflickkitpause", {detail:{paused, playerPaused}}));
  if (!paused && document.hasFocus() && focusBeforePause?.isConnected && document.activeElement === document.body) {
    focusBeforePause.focus({preventScroll:true});
  }
}
function syncMotion() {
  const reducedMotion = motion.matches;
  if (root.dataset.reducedMotion === String(reducedMotion)) return;
  root.dataset.reducedMotion = String(reducedMotion);
  window.dispatchEvent(new CustomEvent("genflickkitmotion", {detail:{reducedMotion}}));
}
function releaseGame() {
  generation++;
  active?.abort();
  const dispose = cleanup;
  cleanup = undefined;
  try { dispose?.(); } catch { report("error", {reason:"cleanup"}); }
  for (const frame of frames.values()) cancel(frame.handle);
  frames.clear();
}
function stop() {
  if (finished) return;
  finished = true;
  session.abort();
  releaseGame();
  progress.close();
}
function fail(reason, line = 0) {
  if (finished) return;
  report("error", {reason, file:modulePath, line});
  stop();
  const problem = element("section");
  problem.className = "gf-failure";
  problem.setAttribute("role","alert");
  problem.tabIndex = -1;
  problem.append(element("h1", document.title), element("p", labels.stopped));
  if (modulePath) {
    const path = element("code", modulePath + (line ? ":" + line : ""));
    path.dir = "ltr";
    problem.append(path);
  }
  root.inert = false;
  root.replaceChildren(problem);
  if (document.hasFocus() && navigator.userActivation?.isActive) problem.focus({preventScroll:true});
}

const progress = connectProgress(() => {
  releaseGame();
  root.replaceChildren();
  playerPaused = false;
  ready = false;
  mount();
}, paused => { menu = paused; syncPause(); });
addEventListener("error", event => {
  if (event.target !== window) return;
  const path = Object.keys(bundle.sources).find(key => event.filename?.endsWith("/" + key) || event.filename === key);
  if (path) modulePath = path;
  fail(marker, event.lineno || 0);
}, listen);
addEventListener("unhandledrejection", () => fail("rejection"), listen);
addEventListener("pagehide", event => {
  if (!event.persisted) stop();
  else { cached = true; syncPause(); }
}, listen);
addEventListener("pageshow", () => { cached = false; syncPause(); syncMotion(); }, listen);
addEventListener("focus", syncMotion, listen);
document.addEventListener("visibilitychange", syncPause, listen);
motion.addEventListener("change", syncMotion, listen);
root.inert = suspended;
root.dataset.reducedMotion = String(motion.matches);
// A new srcdoc can inherit the display preference after its parser runs,
// without a media change event. Reconcile once at the first actual paint.
window.requestAnimationFrame(syncMotion);
for (const type of ["keydown","keyup","pointerdown","pointerup","click"]) {
  addEventListener(type, event => {
    if (suspended && !event.target?.closest?.(".gf-saves,.gf-progress")) event.stopImmediatePropagation();
  }, {capture:true, signal:session.signal});
}
async function mount() {
  if (finished) return;
  marker = "mount";
  if (typeof kit.mount !== "function") { fail("entry"); return; }
  active = new AbortController();
  const current = ++generation;
  try {
    const dispose = await kit.mount({
      root, locale:bundle.locale, seed:bundle.seed, config:{...bundle.config},
      components:kit.components, assets:{...bundle.assets}, signal:active.signal,
      get paused() { return suspended; },
      get reducedMotion() { return motion.matches; },
      emit(event, detail) { if (current === generation) report(event, detail); },
      services:{
        room: window.GenflickGame?.room ?? null,
        save: (slot, value) => current === generation ? progress.save(slot, value) : Promise.resolve(false),
        load: slot => current === generation ? progress.load(slot) : Promise.resolve(null)
      }
    });
    if (typeof dispose === "function") {
      if (current === generation) cleanup = dispose;
      else dispose();
    }
    marker = "gameplay";
    modulePath = "";
  } catch { if (current === generation) fail("mount"); }
}

// Inserting script text as a DOM node keeps arbitrary source (including HTML
// end tags in strings) out of the parser. The URL is a validated workspace
// path, never a URL supplied by a game or a request to fetch a source file.
try {
  marker = "script";
  for (const [path, text] of Object.entries(bundle.sources)) {
    modulePath = path;
    const script = element("script");
    script.textContent = text + "\n//# sourceURL=" + path + "\n";
    document.head.append(script);
    script.remove();
    if (finished) return;
  }
  void mount();
} catch { fail(marker); }
`;
function escaped(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function documentParts(locale, title) {
  const metadata = JSON.stringify({ labels: runtimeCopy(locale), events: KIT_EVENTS, eventType: EVENT_TYPE, limits: diagnosticLimits }).replaceAll("<", "\\u003c");
  const before = `<!doctype html><html lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer"><meta http-equiv="x-dns-prefetch-control" content="off">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; script-src-attr 'none'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src 'none'; worker-src 'none'; object-src 'none'; frame-src about:; base-uri 'none'; form-action 'none'">
<title>${escaped(title)}</title><style>${styles}</style></head><body>
<div id="genflick-kit-root"></div>
<script id="genflick-kit-v1" type="application/json">`;
  const after = `</script>
<script id="genflick-kit-bootstrap">
"use strict";
(({labels, events, eventType, limits}, bundle) => {
${player}
})(${metadata}, JSON.parse(document.getElementById("genflick-kit-v1").textContent));
</script></body></html>`;
  return { before, after };
}
export {
  documentParts
};
