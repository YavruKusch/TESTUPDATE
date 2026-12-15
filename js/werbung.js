// Werbung im Browser: AdSense-Banner + eigenes Vollbild-Fenster mit festen Zeiten (Tunay 2026-12-16): 5 s beim Start,
// 5 s nach jedem Match, 30 s nach jedem 3. Match. Die Laenge bestimmt dieses Fenster, nicht Google; der Anzeigenblock darin ist normale AdSense-Display-Werbung.
// Bleibt komplett aus (kein Skript, kein Platz), solange PUB leer ist oder der Admin-Schalter
// features.werbung aus ist. Plaetze und Haeufigkeit: ROADMAP Entscheidungsstand Punkt 3.
// Zustimmung (KVKK: auch nicht-personalisierte Werbung braucht sie) kommt aus dem Cookie-Fenster von
// index.html (cookieConsent === 'all'); ohne sie gar keine Werbung. Googles Skript erst NACH der Zustimmung.
// Kein ?. / ?? (alte Safari), laeuft ohne Babel.
(function(){
  var PUB = '';                                  // ca-pub-..., kommt mit dem AdSense-Konto
  var SLOT = { unten: '', seite: '', kopf: '', liste: '', voll: '' }; // Anzeigenblock-IDs aus AdSense
  if (location.hostname !== 'play.hupsy.app') PUB = '';   // nur play.hupsy.app zeigt Werbung, wrongway.app bleibt frei (Tunay 2026-10-31); Vorschau geht ueberall
  var BREIT = 1100;                              // ab dieser Fensterbreite Streifen links + rechts auf JEDEM Bildschirm (Tunay 2026-12-15: "ueberall an der Seite, full"; vorher 1280)
  var UNTEN_H = window.innerWidth < 600 ? 50 : 60;                              // reservierte Hoehe unten (px)
  var UNTEN_IM_MATCH = true;                     // auch im Match unten ein Banner (Tunay 2026-12-15: "auch im Spiel drinnen"); das Brett liegt im Rest
  var MATCH = { game: 1, twovtwo: 1, kinghill: 1 };           // Bildschirme mit laufendem Brett
  var STANDARD_JEDES = 3;                        // jedes n-te Match bekommt die LANGE Pause (Tunay 2026-12-16: jedes 3.; Admin-Wert werbungJedes ueberschreibt)
  var KURZ_S = 5, LANG_S = 30, START_S = 5;      // Sekunden: nach jedem Match / jedes n-te Match / beim App-Start

  var vorschau = /[?&]werbungvorschau=1/.test(location.search);  // graue Kaesten statt echter Werbung
  var an = false, vollbild = false, jedes = STANDARD_JEDES, geladen = false, zaehler = 0, faellig = false, faelligSek = KURZ_S, startGezeigt = false, offen = false;
  var bild = 'menu', ok = false, boxen = {};
  function ag(){ return (window.adsbygoogle = window.adsbygoogle || []); }

  function laden(){
    if (geladen || vorschau) return;
    geladen = true;
    ag();
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + PUB;
    document.head.appendChild(s);
  }

  function box(name, css, format){
    if (boxen[name]) return;
    var d = document.createElement('div');
    d.id = 'ww-werbung-' + name;
    d.style.cssText = 'position:fixed;z-index:50;display:flex;align-items:center;justify-content:center;' + css;
    if (vorschau){
      d.style.background = 'rgba(128,128,128,0.35)';
      d.textContent = 'Anzeige';
    } else {
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.cssText = 'display:block;width:100%;height:100%;';
      ins.setAttribute('data-ad-client', PUB);
      ins.setAttribute('data-ad-slot', name === 'unten' ? SLOT.unten : SLOT.seite);
      ins.setAttribute('data-ad-format', format);
      d.appendChild(ins);
    }
    document.body.appendChild(d);
    boxen[name] = d;
    if (!vorschau) ag().push({});
  }

  function weg(name){
    var d = boxen[name];
    if (!d) return;
    if (d.parentNode) d.parentNode.removeChild(d);
    delete boxen[name];
  }

  // Vollbild-Fenster mit festem Countdown (Vorschau: grauer Platzhalter statt Anzeige). Nie zwei gleichzeitig. Kommt keine
  // Anzeige (Werbeblocker, nichts zu liefern), schliesst es nach 2 s: niemand wartet vor einem leeren Feld.
  function zwischen(sek, fertig){
    if (offen){ if (fertig) fertig(); return; }
    offen = true;
    var d = document.createElement('div');
    d.id = 'ww-werbung-vollbild';
    d.style.cssText = 'position:fixed;inset:0;z-index:5000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(8,12,24,0.96);';
    var feld = document.createElement('div');
    feld.style.cssText = 'width:min(336px,92vw);height:min(280px,50vh);display:flex;align-items:center;justify-content:center;overflow:hidden;';
    var ins = null;
    if (vorschau){
      feld.style.background = 'rgba(128,128,128,0.35)';
      feld.style.color = '#fff';
      feld.style.font = '600 18px system-ui,sans-serif';
      feld.textContent = 'Anzeige';
    } else {
      ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.cssText = 'display:block;width:100%;height:100%;';
      ins.setAttribute('data-ad-client', PUB);
      ins.setAttribute('data-ad-slot', SLOT.voll);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      feld.appendChild(ins);
    }
    var zahl = document.createElement('div');
    zahl.style.cssText = 'color:#fff;font:700 20px system-ui,sans-serif;';
    zahl.textContent = sek + ' s';
    d.appendChild(feld); d.appendChild(zahl);
    document.body.appendChild(d);
    if (ins) ag().push({});
    var rest = sek, ende = false, tick = null;
    function schluss(){
      if (ende) return;
      ende = true; clearInterval(tick);
      if (d.parentNode) d.parentNode.removeChild(d);
      offen = false;
      if (fertig) fertig();
    }
    tick = setInterval(function(){ rest--; zahl.textContent = rest + ' s'; if (rest <= 0) schluss(); }, 1000);
    if (ins) setTimeout(function(){ if (ins.getAttribute('data-ad-status') !== 'filled') schluss(); }, 2000);
  }

  function aktualisieren(){
    var zeigen = an && ok;
    var breit = window.innerWidth >= BREIT;
    var unten = zeigen && (!MATCH[bild] || UNTEN_IM_MATCH);
    var seiten = zeigen && breit;
    if (zeigen) laden();
    if (unten) box('unten', 'left:0;right:0;bottom:0;height:' + UNTEN_H + 'px;', 'horizontal'); else weg('unten');
    if (seiten){
      box('links', 'left:0;top:0;width:160px;', 'vertical');
      box('rechts', 'right:0;top:0;width:160px;', 'vertical');
      boxen.links.style.bottom = boxen.rechts.style.bottom = (unten ? UNTEN_H : 0) + 'px';   // bei jedem Wechsel neu
    } else { weg('links'); weg('rechts'); }
    var root = document.documentElement;
    root.classList[unten ? 'add' : 'remove']('ww-werbung-unten');
    root.classList[seiten ? 'add' : 'remove']('ww-werbung-seiten');
    root.style.setProperty('--ww-werbung-unten', (unten ? UNTEN_H : 0) + 'px');
    root.style.setProperty('--ww-werbung-seite', (seiten ? 160 : 0) + 'px');
  }

  window.WWWerbung = {
    // adminCfg aus barricade_admin_config (kommt ohnehin per Listener, kein Extra-Read); zustimmung = Cookie-Fenster
    konfig: function(cfg, zustimmung){
      var f = (cfg && cfg.features) || {};
      ok = zustimmung === true;
      if (geladen && !ok){ location.reload(); return; }   // Zustimmung zurueckgezogen: Google-Skript wieder loswerden
      an = vorschau || (!!f.werbung && !!PUB);
      vollbild = an && (vorschau || !!f.werbungVollbild);
      var n = cfg && cfg.werbungJedes;
      jedes = (typeof n === 'number' && n >= 1 && n <= 50 && Math.floor(n) === n) ? n : STANDARD_JEDES;
      aktualisieren();
      // App-Start: einmal je Seitenaufruf, sobald Zustimmung und Schalter da sind (nicht mitten in einem Match)
      if (vollbild && ok && !startGezeigt && !MATCH[bild]){ startGezeigt = true; zwischen(START_S); }
    },
    // Vollbild erst beim Verlassen des Endbildschirms Richtung Menue: nie mitten in eine Revanche,
    // deren Uhr online schon laeuft
    // liefert true, wenn dabei ein Vollbild angefragt wurde (der App-Hinweis weicht dann)
    bildschirm: function(name){
      var lief = false;
      bild = name;
      if (faellig && !MATCH[name] && name !== 'end'){
        faellig = false;
        if (vollbild && ok){ lief = true; zwischen(faelligSek); }
      }
      aktualisieren();
      return lief;
    },
    // Revanche-Knopf: ist eine Pause faellig, erst die Werbung, dann weiter. Online startet die Revanche erst, wenn
    // beide sie wollen, die Uhr laeuft also noch nicht; der Gegner wartet hoechstens die Werbung ab (5 oder 30 s).
    weiter: function(fn){
      if (!faellig || !vollbild || !ok){ fn(); return; }
      faellig = false;
      zwischen(faelligSek, fn);
    },
    // Handy-Menue: statt Logo + Schriftzug ein 320x100-Platz (Tunay-Wahl B). kopfAktiv entscheidet beim Rendern,
    // kopf(el) fuellt den leeren Platz genau einmal (React ruft den ref bei jedem Rendern erneut auf)
    // Endbildschirm: Karte "Hol dir die App" (Tunay-Wahl B 2026-10-31), nur wo Werbung laeuft; eigener Hinweis, kein Google
    appKarte: function(cfg){
      var f = (cfg && cfg.features) || {};
      return vorschau || (!!f.werbung && !!PUB);
    },
    kopfAktiv: function(cfg, zustimmung){
      var f = (cfg && cfg.features) || {};
      return (vorschau || (!!f.werbung && !!PUB)) && zustimmung === true && window.innerWidth < BREIT;
    },
    kopf: function(el){
      if (!el || el.firstChild || !(vorschau || PUB)) return;
      if (vorschau){
        el.style.cssText += 'background:rgba(128,128,128,0.35);border-radius:10px;display:flex;align-items:center;justify-content:center;';
        el.appendChild(document.createElement('span')).textContent = 'Anzeige';
        return;
      }
      laden();
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.cssText = 'display:inline-block;width:320px;height:100px;max-width:100%;';
      ins.setAttribute('data-ad-client', PUB);
      ins.setAttribute('data-ad-slot', SLOT.kopf);
      el.appendChild(ins);
      ag().push({});
    },
    // Banner ueber der Lobbyliste der Startseite (Tunay 2026-12-16), alle Fensterbreiten
    listeAktiv: function(cfg, zustimmung){
      var f = (cfg && cfg.features) || {};
      return (vorschau || (!!f.werbung && !!PUB)) && zustimmung === true;
    },
    liste: function(el){
      if (!el || el.firstChild || !(vorschau || PUB)) return;
      if (vorschau){
        el.style.cssText += 'background:rgba(128,128,128,0.35);border-radius:10px;display:flex;align-items:center;justify-content:center;';
        el.appendChild(document.createElement('span')).textContent = 'Anzeige';
        return;
      }
      laden();
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.cssText = 'display:block;width:100%;height:100px;';
      ins.setAttribute('data-ad-client', PUB);
      ins.setAttribute('data-ad-slot', SLOT.liste);
      ins.setAttribute('data-ad-format', 'horizontal');
      el.appendChild(ins);
      ag().push({});
    },
    // nach dem Ende eines echten Matches; true = beim naechsten Weg ins Menue kommt ein Vollbild-Versuch
    matchEnde: function(){
      if (!vollbild || !ok) return false;
      zaehler++;
      faelligSek = (zaehler % jedes === 0) ? LANG_S : KURZ_S;
      faellig = true;
      return true;
    }
  };
  window.addEventListener('resize', function(){ if (an) aktualisieren(); });
})();
