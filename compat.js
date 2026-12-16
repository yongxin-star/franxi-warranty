/* ===== FRANXI fitment finder — ported from the original 售后支持 task ===== */
(function () {
  "use strict";

  var RAW = window.FRANXI_COMPAT || [];
  var lang = document.documentElement.lang || "en";
  var zh = lang === "zh-CN";
  var es = lang.indexOf("es") === 0;
  // [0 brand, 1 series, 2 submodel, 3 yearFrom, 4 yearTo, 5 lampType, 6 beam, 7 oem, 8 decoder]
  var DATA = RAW.map(function (r) {
    return {
      brand: r[0], series: r[1], submodel: r[2],
      yearFrom: r[3], yearTo: r[4], lampType: r[5], beam: r[6], oem: r[7],
      fit: !!r[5], decoder: r[8] === 1 || r[8] === "1", note: ""
    };
  });

  var T = zh ? {
    selectYear: "选择年份", selectMake: "选择品牌", selectModel: "选择车型",
    allFunctions: "全部灯位", lowBeam: "近光灯", highBeam: "远光灯", allTrims: "全部配置",
    search: "查询", clear: "清除", updating: "数据更新中",
    covered: "已覆盖 {n} 款车型", results: "{n} 条结果", result: "{n} 条结果",
    selectPrompt: "请选择年份、品牌和车型，查看对应车灯。",
    noRecord: "该车型暂无匹配记录。请邮件告知品牌、车型和年份，我们为您确认。",
    fits: "可直接替换", decoder: "建议加装解码器",
    factoryNote: "部分配置为原厂 {kind} — 下单前请确认",
    twoBulbs: "该车远近光使用不同型号灯泡，两种型号均有对应产品。",
    appliesTo: "适用于：", notDropIn: "非直接替换安装",
    factoryLed: "原厂 <b>LED</b> 大灯",
    factoryHid: "原厂 <b>{text}</b> {kind} 大灯",
    noFitNote: "该车原厂配备 {kind} 大灯总成，替换灯泡无法直接替换原车灯泡。请邮件发送车型年份和大灯照片，我们确认是否有转接方案。",
    oeBulb: "原厂灯泡", oeBulbs: "原厂灯泡", highLow: "远近光一体",
    hid: "HID", led: "LED", hidLed: "HID / LED"
  } : es ? {
    selectYear: "Seleccionar año", selectMake: "Seleccionar marca", selectModel: "Seleccionar modelo",
    allFunctions: "Todas las funciones", lowBeam: "Luz de cruce", highBeam: "Luz de carretera", allTrims: "Todas las versiones",
    search: "Buscar", clear: "Limpiar", updating: "Actualizando datos",
    covered: "{n} modelos cubiertos", results: "{n} resultados", result: "{n} resultado",
    selectPrompt: "Selecciona el año, la marca y el modelo para ver la bombilla compatible.",
    noRecord: "No hay registro de compatibilidad para este vehículo. Envíanos la marca, el modelo y el año por correo y lo confirmaremos.",
    fits: "Instalación directa", decoder: "Se recomienda decodificador",
    factoryNote: "Algunas versiones son de fábrica con {kind}: confirma antes de comprar",
    twoBulbs: "Este vehículo usa bombillas distintas para la luz de cruce y de carretera. Ambos tipos están disponibles.",
    appliesTo: "Aplica a: ", notDropIn: "No es instalación directa",
    factoryLed: "Faros <b>LED</b> de fábrica",
    factoryHid: "Faros <b>{text}</b> {kind} de fábrica",
    noFitNote: "Este vehículo salió de fábrica con faros {kind}, por lo que una bombilla de repuesto no puede sustituir directamente la original. Envíanos el año del vehículo y una foto del faro; confirmaremos si existe una solución con adaptador.",
    oeBulb: "Bombilla original", oeBulbs: "Bombillas originales", highLow: "luz de cruce y carretera",
    hid: "HID", led: "LED", hidLed: "HID / LED"
  } : {
    selectYear: "Select Year", selectMake: "Select Make", selectModel: "Select Model",
    allFunctions: "All Functions", lowBeam: "Low Beam", highBeam: "High Beam", allTrims: "All trims",
    search: "Search", clear: "Clear", updating: "Updating",
    covered: "{n} models covered", results: "{n} results", result: "{n} result",
    selectPrompt: "Select your year, make and model to see the matching headlight.",
    noRecord: "No fitment record for that vehicle. Email us your make, model and year and we will confirm.",
    fits: "Drop-in fit", decoder: "Decoder recommended",
    factoryNote: "Some trims are factory {kind} — confirm before ordering",
    twoBulbs: "This vehicle uses different bulbs for high and low beam. Both types are available.",
    appliesTo: "Applies to: ", notDropIn: "Not a drop-in fit",
    factoryLed: "Factory <b>LED</b> headlights",
    factoryHid: "Factory <b>{text}</b> {kind} headlights",
    noFitNote: "This vehicle left the factory with {kind} headlight assemblies, so a replacement LED bulb cannot simply replace the original. Email us your model year and a photo of the headlight — we will confirm whether an adapter route exists.",
    oeBulb: "OE bulb", oeBulbs: "OE bulbs", highLow: "high &amp; low beam",
    hid: "HID", led: "LED", hidLed: "HID / LED"
  };

  var YMM = { year: "", make: "", model: "", trim: "" };
  var $ = function (id) { return document.getElementById(id); };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function inRange(c, y) {
    var a = Math.min(c.yearFrom, c.yearTo), b = Math.max(c.yearFrom, c.yearTo);
    return y >= a && y <= b;
  }
  function yearsAll() {
    var ys = [];
    DATA.forEach(function (c) {
      var a = Math.min(c.yearFrom, c.yearTo), b = Math.max(c.yearFrom, c.yearTo);
      for (var y = a; y <= b && y - a < 40; y++) if (ys.indexOf(y) < 0) ys.push(y);
    });
    return ys.sort(function (x, y) { return y - x; });
  }
  function uniqSorted(list) {
    list.sort();
    return list.filter(function (v, i) { return i === 0 || v !== list[i - 1]; });
  }
  function fillSelect(id, list, placeholder, keep) {
    var sel = $(id);
    if (!sel) return "";
    if (!list.length) {
      sel.innerHTML = '<option value="">' + esc(placeholder) + "</option>";
      sel.value = "";
      return "";
    }
    sel.innerHTML = '<option value="">' + esc(placeholder) + "</option>" + list.map(function (v) {
      return '<option value="' + esc(v) + '">' + esc(v) + "</option>";
    }).join("");
    if (keep && list.indexOf(keep) >= 0) sel.value = keep;
    return sel.value;
  }
  var _coverage = 0;
  function coverageCount() {
    if (_coverage) return _coverage;
    var seen = {};
    DATA.forEach(function (c) { if (c.brand && c.series) seen[c.brand + "|" + c.series] = 1; });
    _coverage = Object.keys(seen).length;
    return _coverage;
  }
  function countText(n) {
    return (n === 1 ? T.result : T.results).replace("{n}", n);
  }

  function renderYmm() {
    var years = yearsAll();
    var result = $("compatResult");
    var cnt = $("compatCount");
    if (!years.length) {
      fillSelect("cYear", [], T.updating);
      fillSelect("cMake", [], "-");
      fillSelect("cModel", [], "-");
      var t = $("cTrim"); if (t) t.hidden = true;
      if (cnt) cnt.textContent = "";
      if (result) result.innerHTML = '<div class="compat-empty">' + esc(T.updating) + "</div>";
      return;
    }
    fillSelect("cYear", years.map(String), T.selectYear, YMM.year);
    if (cnt) cnt.textContent = T.covered.replace("{n}", coverageCount().toLocaleString("en-US"));
    if (!YMM.year && result) result.innerHTML = '<div class="compat-empty">' + esc(T.selectPrompt) + "</div>";
    renderMakes();
  }
  function renderMakes() {
    YMM.year = ($("cYear") || {}).value || "";
    YMM.make = ""; YMM.model = ""; YMM.trim = "";
    var list = [];
    if (YMM.year) {
      var y = Number(YMM.year);
      DATA.forEach(function (c) { if (c.brand && inRange(c, y)) list.push(c.brand); });
    }
    fillSelect("cMake", uniqSorted(list), T.selectMake);
    renderModels();
  }
  function renderModels() {
    YMM.make = ($("cMake") || {}).value || "";
    YMM.model = ""; YMM.trim = "";
    var list = [];
    if (YMM.year && YMM.make) {
      var y = Number(YMM.year);
      DATA.forEach(function (c) {
        if (c.brand === YMM.make && c.series && inRange(c, y)) list.push(c.series);
      });
    }
    fillSelect("cModel", uniqSorted(list), T.selectModel);
    renderTrims();
  }
  function renderTrims() {
    YMM.model = ($("cModel") || {}).value || "";
    YMM.trim = "";
    var wrap = $("cTrim");
    var list = [];
    if (YMM.year && YMM.make && YMM.model) {
      var y = Number(YMM.year);
      DATA.forEach(function (c) {
        if (c.brand === YMM.make && c.series === YMM.model && c.submodel && inRange(c, y)) list.push(c.submodel);
      });
    }
    list = uniqSorted(list);
    if (!wrap) return renderCompatResult();
    if (!list.length) {
      wrap.hidden = true;
      fillSelect("cTrim", [], T.allTrims);
    } else {
      wrap.hidden = false;
      fillSelect("cTrim", list, T.allTrims);
    }
    renderCompatResult();
  }

  function lampSig(x) { return (x.lampType || "") + "|" + (x.beam || "") + "|" + (x.oem || ""); }
  function addTo(g, c) {
    if (c.fit) g.hasFit = true;
    if (c.submodel && g.subs.indexOf(c.submodel) < 0) g.subs.push(c.submodel);
    if (c.lampType && !g.lamps.some(function (x) { return x.lamp === c.lampType; })) {
      g.lamps.push({ lamp: c.lampType, beam: c.beam || "" });
    }
    if (c.oem && g.oems.indexOf(c.oem) < 0) g.oems.push(c.oem);
    g.yearFrom = Math.min(g.yearFrom, Number(c.yearFrom));
    g.yearTo = Math.max(g.yearTo, Number(c.yearTo));
    if (c.decoder) g.decoder = true;
    if (!g.note && c.note) g.note = c.note;
  }
  function groupMatches(list) {
    var byTrim = !!YMM.trim;
    var base = [], idx = {};
    list.forEach(function (c) {
      var k = c.brand + "|" + c.series + "|" + (c.submodel || "");
      if (!(k in idx)) {
        idx[k] = base.length;
        base.push({
          brand: c.brand, series: c.series, submodel: c.submodel,
          subs: [], lamps: [], oems: [],
          yearFrom: Number(c.yearFrom), yearTo: Number(c.yearTo),
          decoder: false, note: "", hasFit: false
        });
      }
      addTo(base[idx[k]], c);
    });
    if (byTrim) return base;
    var out = [], map = {};
    base.forEach(function (g) {
      var ks = g.lamps.map(function (x) { return x.lamp + "@" + x.beam; }).sort().join("+") + "||" + g.oems.slice().sort().join("+");
      var k = g.brand + "|" + g.series + "|" + ks;
      if (!(k in map)) {
        map[k] = out.length;
        out.push({
          brand: g.brand, series: g.series, submodel: "",
          subs: g.subs.slice(), lamps: g.lamps.slice(), oems: g.oems.slice(),
          yearFrom: g.yearFrom, yearTo: g.yearTo,
          decoder: g.decoder, note: g.note, hasFit: g.hasFit
        });
        return;
      }
      var t = out[map[k]];
      g.subs.forEach(function (s) { if (t.subs.indexOf(s) < 0) t.subs.push(s); });
      t.yearFrom = Math.min(t.yearFrom, g.yearFrom);
      t.yearTo = Math.max(t.yearTo, g.yearTo);
      if (g.hasFit) t.hasFit = true;
      if (g.decoder) t.decoder = true;
      if (!t.note && g.note) t.note = g.note;
    });
    return out;
  }

  function renderCompatResult() {
    var host = $("compatResult");
    var cnt = $("compatCount");
    YMM.trim = ($("cTrim") || {}).value || "";
    if (!YMM.year || !YMM.make || !YMM.model) {
      if (cnt) cnt.textContent = T.covered.replace("{n}", coverageCount().toLocaleString("en-US"));
      if (host) host.innerHTML = '<div class="compat-empty">' + esc(T.selectPrompt) + "</div>";
      return;
    }
    var y = Number(YMM.year);
    var beam = ($("cBeam") || {}).value || "";
    var matches = DATA.filter(function (c) {
      if (c.brand !== YMM.make || c.series !== YMM.model || !inRange(c, y)) return false;
      if (YMM.trim && c.submodel && c.submodel !== YMM.trim) return false;
      if (beam && c.beam && c.beam !== beam && c.beam !== "both") return false;
      return true;
    });
    matches = matches.filter(function (c) {
      if (c.submodel) return true;
      return !matches.some(function (o) { return o.submodel && lampSig(o) === lampSig(c); });
    });
    if (!matches.length) {
      if (cnt) cnt.textContent = countText(0);
      if (host) host.innerHTML = '<div class="compat-empty">' + esc(T.noRecord) + "</div>";
      return;
    }
    var groups = groupMatches(matches);
    if (cnt) cnt.textContent = countText(groups.length);
    if (host) host.innerHTML = groups.map(function (g) {
      return g.hasFit ? compatibleCard(g) : noFitCard(g);
    }).join("");
  }

  function nameHtml(g, hideSub) {
    var sub = (g.submodel && !hideSub)
      ? '<span class="submodel">' + esc(g.submodel) + "</span>" : "";
    return '<span class="name">' + esc(g.brand) + " · " + esc(g.series) + sub + "</span>";
  }
  function trimsLine(g) {
    if (YMM.trim || !g.subs || !g.subs.length) return "";
    var txt = g.subs.length <= 4
      ? g.subs.join(" / ")
      : g.subs.slice(0, 3).join(" / ") + " / +" + (g.subs.length - 3) + " more";
    return '<p class="note trims">' + esc(T.appliesTo) + esc(txt) + "</p>";
  }
  function yearRange(g) { return g.yearFrom === g.yearTo ? String(g.yearFrom) : g.yearFrom + "–" + g.yearTo; }
  function beamLabel(b) { return b === "both" ? T.highLow : (b === "high" ? T.highBeam : (b === "low" ? T.lowBeam : "")); }
  function lampHtml(items) {
    if (!items.length) return "<b>TBC</b>";
    return items.map(function (x) {
      return "<b>" + esc(x.lamp) + "</b>" + (x.beam ? ' <em class="beam">' + beamLabel(x.beam) + "</em>" : "");
    }).join(" + ");
  }
  function oemKind(text) {
    var hid = /D\d[SR]/i.test(text), led = /LED/i.test(text);
    return hid && led ? T.hidLed : (hid ? T.hid : T.led);
  }
  function compatibleCard(g) {
    var oemText = g.oems.length
      ? '<span class="warn-pill">' + esc(T.factoryNote.replace("{kind}", oemKind(g.oems.join(" ")))) + "</span>"
      : "";
    return '<div class="compat-card">' +
      '<div class="top">' + nameHtml(g, !YMM.trim) +
        '<span class="year">' + yearRange(g) + "</span>" +
        '<span class="lamp">' + esc(g.lamps.length > 1 ? T.oeBulbs : T.oeBulb) + " " + lampHtml(g.lamps) + "</span>" +
      "</div>" +
      '<div class="fit-row">' +
        '<span class="fit-pill">' + T.fits + "</span>" +
        (g.decoder ? '<span class="warn-pill">' + esc(T.decoder) + "</span>" : "") + oemText +
      "</div>" +
      (g.lamps.length > 1 ? '<p class="note">' + esc(T.twoBulbs) + "</p>" : "") +
      (g.note ? '<p class="note">' + esc(g.note) + "</p>" : "") +
      trimsLine(g) +
    "</div>";
  }
  function noFitCard(g) {
    var text = g.oems.join(" + ") || "LED";
    var kind = oemKind(text);
    var label = /^LED$/i.test(text)
      ? T.factoryLed
      : T.factoryHid.replace("{text}", esc(text)).replace("{kind}", kind);
    return '<div class="compat-card no-fit">' +
      '<div class="top">' + nameHtml(g, true) +
        '<span class="year">' + yearRange(g) + "</span>" +
        '<span class="lamp">' + label + "</span>" +
      "</div>" +
      '<div class="fit-row"><span class="nofit-pill">' + esc(T.notDropIn) + "</span></div>" +
      '<p class="note">' + esc(T.noFitNote.replace("{kind}", kind)) + "</p>" +
      (g.note ? '<p class="note">' + esc(g.note) + "</p>" : "") +
      trimsLine(g) +
    "</div>";
  }

  function clearYmm() {
    YMM = { year: "", make: "", model: "", trim: "" };
    var b = $("cBeam"); if (b) b.value = "";
    renderYmm();
  }

  $("cYear") && $("cYear").addEventListener("change", renderMakes);
  $("cMake") && $("cMake").addEventListener("change", renderModels);
  $("cModel") && $("cModel").addEventListener("change", renderTrims);
  $("cTrim") && $("cTrim").addEventListener("change", renderCompatResult);
  $("cBeam") && $("cBeam").addEventListener("change", renderCompatResult);
  $("ymmFind") && $("ymmFind").addEventListener("click", renderCompatResult);
  $("ymmClear") && $("ymmClear").addEventListener("click", clearYmm);

  renderYmm();
})();
