// Körs först på varje sida i den fristående versionen. Sidan kan ligga i vilken mapp som helst, så adresserna räknas ut här.
(function () {
  var B = new URL('..', document.currentScript.src).pathname.replace(/\/$/, ''), hamta = self.fetch.bind(self), paket = {}, server;
  self.__BAS = B;
  self.__ut = function (h) { document.write(h.split('/__BAS__').join(B)); };
  // Sidorna som laddas när man klickar runt ligger samlade i några få filer.
  var sida = function (vag) {
    var del = vag.split('/')[0].replace(/[^a-z]/g, '') || 'hem'; if (vag.indexOf('/') < 0) del = 'hem';
    return (paket[del] = paket[del] || hamta(B + '/nx/sidor/' + del + '.json').then(function (r) { return r.ok ? r.json() : {}; })).then(function (p) { return p[vag]; });
  };
  // Modeller, databas och buntar ligger som text. Här blir de vanliga filer igen.
  var binar = function (adress, val) {
    return hamta(adress + '.txt', val).then(function (r) { return r.ok ? r.text().then(function (t) {
      var d; if (Uint8Array.fromBase64) d = Uint8Array.fromBase64(t); else { var s = atob(t), n = s.length; d = new Uint8Array(n); while (n--) d[n] = s.charCodeAt(n); }
      return new Response(d, { status: 200, headers: { 'content-type': 'application/octet-stream', 'content-length': String(d.length) } });
    }) : r; });
  };
  // Filmens bilder ligger i buntar. En bunt hämtas en gång och delas sedan upp.
  var buntar = {}, filmlista, bunt = function (adress) { return (buntar[adress] = buntar[adress] || binar(B + adress).then(function (r) { if (!r.ok) throw new Error(adress); return r.blob(); })); };
  var filmruta = function (mapp, nr) {
    return (filmlista = filmlista || hamta(B + '/nx/film.json').then(function (r) { return r.json(); })).then(function (l) {
      var d = l[mapp] && l[mapp][nr]; if (!d) return new Response('', { status: 404 });
      return bunt((mapp.indexOf('runt/') ? '/startfilm/' : '/produkter/') + mapp + '/' + d[0] + '.bin').then(function (b) { return new Response(b.slice(d[1], d[2], 'image/webp'), { status: 200 }); });
    });
  };
  self.fetch = function (vad, val) {
    var u; try { u = new URL(vad instanceof Request ? vad.url : vad, document.baseURI); } catch (e) { return hamta(vad, val); }
    if (u.origin !== location.origin) return hamta(vad, val);
    var vag = u.pathname.indexOf(B + '/') === 0 ? u.pathname.slice(B.length) : u.pathname;
    if (/\.(glb|bin|data)$/.test(vag)) return binar(u.href, val);
    if (vag === '/testlage/databas') return hamta(B + '/nx/databas.txt');
    if (vag.indexOf('/api/') === 0) return (server = server || import(B + '/nx/server.js')).then(function (m) { return m.svara(vag, new Request(u.href, val)); });
    var ruta = /^\/(?:startfilm|produkter(?=\/runt\/))\/(\w+|runt\/\w+)\/(\d+)\.webp$/.exec(vag); if (ruta) return filmruta(ruta[1], Number(ruta[2]));
    if (/\.txt$/.test(vag)) return sida(vag.slice(1)).then(function (t) {
      if (t === undefined) return new Response('', { status: 404 });
      var r = new Response(t.split('/__BAS__').join(B), { status: 200, headers: { 'content-type': 'text/plain' } }); Object.defineProperty(r, 'url', { value: u.href }); return r;
    });
    return hamta(vad, val);
  };
  // Appen öppnar villkor och liknande i ett nytt fönster. Här visas de i samma.
  var oppna = self.open; self.open = function (url) { var u; try { u = new URL(url, document.baseURI); } catch (e) { return oppna.apply(self, arguments); } if (u.origin !== location.origin) return oppna.apply(self, arguments); if (!/\/$|\.\w+$/.test(u.pathname)) u.pathname += '/'; location.assign(u.href); return self; };
  // Bilder på gamla köp ligger i databasen utan sidans mapp framför sig.
  var ratt = function (v) { return B && /^\/(produkter|bilder)\//.test(v) ? B + v : v; }, bild = HTMLImageElement.prototype, satt = Element.prototype.setAttribute, src = Object.getOwnPropertyDescriptor(bild, 'src');
  bild.setAttribute = function (n, v) { return satt.call(this, n, n === 'src' ? ratt(v) : v); };
  Object.defineProperty(bild, 'src', { configurable: true, enumerable: true, get: src.get, set: function (v) { src.set.call(this, ratt(v)); } });
})();
