/* ============================================================
   diagram.js  —  SVG構成図レンダラ
   ・広域ネットワーク構成図（wan）
   ・拠点物理構成図（site）
   ・マルチクラウド構成図（cloud）
   ============================================================ */
(function (global) {
  'use strict';

  var CAT = global.CATALOG;

  var S = {
    ink: '#1b2430', muted: '#64748b', faint: '#94a3b8',
    band: '#f5f8fc', bandLine: '#dbe4ee',
    card: '#ffffff', cardLine: '#c3d0de',
    wire: '#41556b', wireDash: '#7c8fa5',
    accent: '#2f6fed', green: '#1f9d76', red: '#d9534f', purple: '#7a5af5',
    font: 'Segoe UI, Yu Gothic UI, Meiryo, sans-serif'
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function clip(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-family="' + S.font + '"' +
      ' font-size="' + (o.size || 11) + '"' +
      ' font-weight="' + (o.weight || 400) + '"' +
      ' fill="' + (o.fill || S.ink) + '"' +
      ' text-anchor="' + (o.anchor || 'start') + '"' +
      (o.opacity ? ' opacity="' + o.opacity + '"' : '') + '>' + esc(s) + '</text>';
  }
  function rect(x, y, w, h, o) {
    o = o || {};
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' +
      ' rx="' + (o.r === undefined ? 6 : o.r) + '"' +
      ' fill="' + (o.fill || S.card) + '"' +
      ' stroke="' + (o.stroke || S.cardLine) + '"' +
      ' stroke-width="' + (o.sw || 1.2) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + '/>';
  }
  function line(x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' +
      ' stroke="' + (o.stroke || S.wire) + '" stroke-width="' + (o.sw || 1.6) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') +
      (o.marker ? ' marker-end="url(#arrow)"' : '') + '/>';
  }
  /** 縦→横→縦のエルボ結線 */
  function elbow(x1, y1, x2, y2, o) {
    o = o || {};
    var my = o.mid === undefined ? (y1 + y2) / 2 : o.mid;
    var d = 'M' + x1 + ' ' + y1 + ' V' + my + ' H' + x2 + ' V' + y2;
    return '<path d="' + d + '" fill="none" stroke="' + (o.stroke || S.wire) + '"' +
      ' stroke-width="' + (o.sw || 1.6) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + ' stroke-linejoin="round"/>';
  }
  function badge(x, y, t, color) {
    var w = t.length * 6.4 + 14;
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="8" fill="' + color + '" opacity=".14"/>' +
      txt(x + w / 2, y + 11.5, t, { size: 9.5, weight: 700, fill: color, anchor: 'middle' });
  }

  /* 図面枠・タイトルブロック */
  function titleBlock(W, title, model) {
    var r = model.req;
    var d = new Date();
    var stamp = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    var cond = [
      '利用者数 ' + r.employees.toLocaleString() + '名',
      '拠点数 ' + r.sites.length,
      CAT.VENDORS[r.vendor].name,
      { ipvpn: '閉域網', internetvpn: 'インターネットVPN', sdwan: 'SD-WAN' }[r.wanType],
      { none: '冗長なし', line: '回線冗長', device: '機器＋回線冗長', full: 'フル冗長' }[r.redundancy]
    ].join('　/　');
    return rect(0, 0, W, 62, { r: 0, fill: '#fff', stroke: 'none' }) +
      line(0, 62, W, 62, { stroke: S.bandLine, sw: 1 }) +
      '<rect x="0" y="0" width="5" height="62" fill="' + S.accent + '"/>' +
      txt(20, 26, title, { size: 16, weight: 700 }) +
      txt(20, 46, cond, { size: 10.5, fill: S.muted }) +
      txt(W - 20, 26, esc(r.companyName), { size: 12, weight: 600, anchor: 'end' }) +
      txt(W - 20, 46, '自動生成 ' + stamp + '（一般論に基づく概算構成）', { size: 9.5, fill: S.faint, anchor: 'end' });
  }

  function legend(x, y, items) {
    var s = txt(x, y, '凡例', { size: 10, weight: 700, fill: S.muted });
    items.forEach(function (it, i) {
      var yy = y + 16 + i * 15;
      s += line(x, yy - 4, x + 26, yy - 4, { stroke: it.color, sw: it.sw || 1.8, dash: it.dash });
      s += txt(x + 33, yy, it.text, { size: 10, fill: S.muted });
    });
    return s;
  }

  function defs() {
    return '<defs>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0 0 L10 5 L0 10 z" fill="' + S.wire + '"/></marker>' +
      '<filter id="sh" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0b1b2b" flood-opacity=".10"/></filter>' +
      '</defs>';
  }

  function svgWrap(W, H, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      defs() + '<rect width="' + W + '" height="' + H + '" fill="#ffffff"/>' + body + '</svg>';
  }

  /* 拠点をタイプ別にグループ化（広域図の可読性確保） */
  function groupSites(sites) {
    var map = {}, order = [];
    sites.forEach(function (r) {
      var k = r.site.type;
      if (!map[k]) { map[k] = { type: k, label: r.typeLabel, icon: r.icon, list: [] }; order.push(k); }
      map[k].list.push(r);
    });
    return order.sort(function (a, b) { return CAT.SITE_TYPES[a].order - CAT.SITE_TYPES[b].order; })
      .map(function (k) {
        var g = map[k];
        g.count = g.list.length;
        g.users = g.list.reduce(function (a, r) { return a + r.users; }, 0);
        g.rep = g.list[0];
        return g;
      });
  }

  /* ============================================================
     ① 広域ネットワーク構成図
     ============================================================ */
  function renderWan(model, opt) {
    var r = model.req, ic = { useOfficial: opt.useOfficial, vendor: r.vendor };
    var groups = groupSites(model.sites);
    var clouds = model.clouds;

    var cardW = 208, cardH = 132, gapX = 22;
    var perRow = Math.min(groups.length, 5);
    var rows = Math.ceil(groups.length / 5);
    var cloudW = 178, cloudH = 96;

    var W = Math.max(1180,
      clouds.length * (cloudW + 26) + 90,
      perRow * (cardW + gapX) + 90);
    // クラウド間相互接続の弧を描く分だけ、全体を下へずらして余白を確保する
    var meshGap = (r.cloudMesh && clouds.length > 1) ? 48 : 0;
    var yCloud = 96 + meshGap, yLink = 244 + meshGap, yWan = 372 + meshGap, ySite = 520 + meshGap;
    var H = ySite + rows * (cardH + 26) + 132;

    var b = titleBlock(W, '広域ネットワーク構成図（WAN／マルチクラウド）', model);

    /* --- 帯の背景 --- */
    b += rect(24, yCloud - 26, W - 48, cloudH + 44, { fill: S.band, stroke: S.bandLine, dash: '4 3' });
    b += txt(36, yCloud - 10, 'パブリッククラウド', { size: 10, weight: 700, fill: S.muted });
    b += rect(24, ySite - 28, W - 48, rows * (cardH + 26) + 34, { fill: S.band, stroke: S.bandLine, dash: '4 3' });
    b += txt(36, ySite - 12, '拠点（物理ネットワーク）', { size: 10, weight: 700, fill: S.muted });

    /* --- クラウド --- */
    var anyPrivate = false, anyInternet = false;
    var cx0 = (W - (clouds.length * (cloudW + 26) - 26)) / 2;
    clouds.forEach(function (c, i) {
      var x = cx0 + i * (cloudW + 26);
      if (c.connectType === 'private') anyPrivate = true; else anyInternet = true;
      b += rect(x, yCloud, cloudW, cloudH, { stroke: c.def.color, sw: 1.6 });
      b += '<rect x="' + x + '" y="' + yCloud + '" width="' + cloudW + '" height="4" rx="2" fill="' + c.def.color + '"/>';
      b += global.Icons.render('cloud-' + c.id, x + 10, yCloud + 12, 42, ic);
      b += txt(x + 60, yCloud + 30, c.def.name, { size: 13, weight: 700, fill: c.def.color });
      b += txt(x + 60, yCloud + 45, clip(c.roleLabel, 16), { size: 9.5, fill: S.muted });
      b += txt(x + 12, yCloud + 70, clip(c.connectName, 26), { size: 10, weight: 600 });
      b += txt(x + 12, yCloud + 85, c.hub ? clip('ハブ：' + c.hub, 28) : '', { size: 9.5, fill: S.muted });
      // 接続線
      var target = c.connectType === 'private' ? W * 0.68 : W * 0.30;
      b += elbow(x + cloudW / 2, yCloud + cloudH, target, yLink,
        { mid: yCloud + cloudH + 22, stroke: c.def.color, sw: 1.8, dash: c.connectType === 'private' ? null : '5 3' });
      if (c.connectLines > 1) {
        b += badge(x + cloudW - 52, yCloud + cloudH - 20, '冗長2経路', c.def.color);
      }
    });

    /* --- 接続基盤（インターネット／閉域接続サービス） --- */
    if (anyInternet) {
      var xi = W * 0.30;
      b += global.Icons.render('internet', xi - 30, yLink, 60, ic);
      b += txt(xi, yLink + 76, 'インターネット', { size: 11, weight: 700, anchor: 'middle' });
      b += txt(xi, yLink + 90, r.sase ? 'SASE／SWG経由' : 'IPsec VPN／SSL', { size: 9.5, fill: S.muted, anchor: 'middle' });
      b += elbow(xi, yLink + 96, W / 2 - 90, yWan, { mid: yWan - 26, dash: '5 3' });
    }
    if (anyPrivate) {
      var xp = W * 0.68;
      b += global.Icons.render('private-link', xp - 42, yLink + 4, 84, ic);
      b += txt(xp, yLink + 76, '閉域接続サービス', { size: 11, weight: 700, anchor: 'middle' });
      b += txt(xp, yLink + 90, '専用線／キャリア閉域', { size: 9.5, fill: S.muted, anchor: 'middle' });
      b += elbow(xp, yLink + 96, W / 2 + 90, yWan, { mid: yWan - 26 });
    }
    if (r.cloudMesh && clouds.length > 1) {
      var fx = cx0 + cloudW / 2, lx = cx0 + (clouds.length - 1) * (cloudW + 26) + cloudW / 2;
      b += '<path d="M' + fx + ' ' + (yCloud - 8) + ' Q' + ((fx + lx) / 2) + ' ' + (yCloud - 54) + ' ' + lx + ' ' + (yCloud - 8) + '" ' +
        'fill="none" stroke="' + S.purple + '" stroke-width="1.6" stroke-dasharray="6 3"/>';
      b += txt((fx + lx) / 2, yCloud - 34, 'クラウド間相互接続', { size: 10, weight: 600, fill: S.purple, anchor: 'middle' });
    }

    /* --- 企業WAN --- */
    var wanW = 460, wanX = (W - wanW) / 2;
    var wanName = { ipvpn: '閉域WAN（IP-VPN／広域イーサネット）', internetvpn: 'インターネットVPN網', sdwan: 'SD-WAN オーバーレイ' }[r.wanType];
    var wanIcon = { ipvpn: 'wan-cloud', internetvpn: 'wan-cloud', sdwan: 'sdwan-cloud' }[r.wanType];
    b += rect(wanX, yWan, wanW, 96, { fill: '#eef4fd', stroke: S.accent, sw: 1.8 });
    b += global.Icons.render(wanIcon, wanX + 14, yWan + 22, 54, ic);
    b += txt(wanX + 78, yWan + 34, wanName, { size: 13, weight: 700, fill: S.accent });
    b += txt(wanX + 78, yWan + 53, '拠点数 ' + r.sites.length + '　/　WAN契約帯域 合計 ' + model.fmtBw(model.totals.wanBw), { size: 10, fill: S.muted });
    b += txt(wanX + 78, yWan + 69, (r.lbo ? 'ローカルブレイクアウト有効' : '本社集約型インターネット出口') +
      (r.wanType === 'sdwan' ? '　/　回線アクティブ・アクティブ' : ''), { size: 10, fill: S.muted });
    b += txt(wanX + 78, yWan + 85, '経路制御：' + (r.wanType === 'sdwan' ? 'アプリケーション単位のポリシー制御' : 'BGP／スタティック'), { size: 9.5, fill: S.faint });

    /* --- 拠点カード --- */
    groups.forEach(function (g, i) {
      var col = i % 5, row = Math.floor(i / 5);
      var n = Math.min(groups.length - row * 5, 5);
      var x0 = (W - (n * (cardW + gapX) - gapX)) / 2;
      var x = x0 + col * (cardW + gapX), y = ySite + row * (cardH + 26);
      var rep = g.rep;

      b += rect(x, y, cardW, cardH, { filter: true });
      b += '<rect x="' + x + '" y="' + y + '" width="' + cardW + '" height="3" rx="1.5" fill="' + S.accent + '"/>';
      b += global.Icons.render(g.icon, x + 8, y + 10, 40, ic);
      b += txt(x + 54, y + 27, clip(g.label, 12), { size: 12, weight: 700 });
      b += txt(x + 54, y + 42, g.count + '拠点　計' + g.users.toLocaleString() + '名', { size: 9.5, fill: S.muted });
      if (g.count > 1) b += badge(x + cardW - 46, y + 8, '×' + g.count, S.accent);

      var lines = [
        'RT：' + clip(rep.router.model.model, 22) + (rep.router.count > 1 ? ' ×2（冗長）' : ''),
        (rep.fw ? 'FW：' + clip(rep.fw.model.model, 22) : 'FW：センタ集約'),
        (rep.coreSw ? 'SW：' + clip(rep.coreSw.model.model, 20) : 'SW：アクセス層のみ'),
        'AP ' + (rep.ap ? rep.ap.count : 0) + '台　/　ポート ' + rep.portDemand,
        'WAN：' + rep.wan.bwLabel + '　' + (rep.wan.lines > 1 ? '2回線' : '1回線')
      ];
      lines.forEach(function (t, k) {
        b += txt(x + 11, y + 62 + k * 14, t, { size: 9.5, fill: k === 4 ? S.accent : S.ink });
      });

      // WANへの結線
      b += elbow(x + cardW / 2, y, W / 2, yWan + 96,
        { mid: ySite - 40, dash: rep.wan.lines > 1 ? null : '4 3' });
      if (rep.wan.lines > 1) {
        b += elbow(x + cardW / 2 + 6, y, W / 2 + 6, yWan + 96, { mid: ySite - 34, dash: '4 3', stroke: S.wireDash, sw: 1.2 });
      }
    });

    /* --- 凡例・注記 --- */
    var ly = H - 96;
    b += legend(36, ly, [
      { color: S.wire, text: '物理／閉域回線（主回線）' },
      { color: S.wireDash, text: 'インターネット回線・バックアップ経路', dash: '4 3' },
      { color: S.purple, text: 'クラウド間の論理接続', dash: '6 3' }
    ]);
    b += txt(W - 36, ly + 4, '※ 本図は利用者数・業種プロファイルからの自動生成（一般論の概算）です。', { size: 9.5, fill: S.faint, anchor: 'end' });
    b += txt(W - 36, ly + 19, '　 実設計では回線契約・既存設備・棟内配線・OT要件の実測に基づく見直しが必要です。', { size: 9.5, fill: S.faint, anchor: 'end' });
    b += txt(W - 36, ly + 38, '機器型番は各社の位置づけに基づく候補です（最新カタログでの確認を前提とします）。', { size: 9.5, fill: S.faint, anchor: 'end' });

    return svgWrap(W, H, b);
  }

  /* ============================================================
     ② 拠点物理構成図
     ============================================================ */
  function renderSite(model, opt) {
    var r = model.req, ic = { useOfficial: opt.useOfficial, vendor: r.vendor };
    var s = model.sites.filter(function (x) { return x.site.id === opt.siteId; })[0] || model.sites[0];

    var W = 1180, colX = 200;      // 左の層ラベル幅
    var yTop = 96;
    var rowGap = 106;
    var rowsDef = [];

    rowsDef.push({ key: 'wan', label: 'WAN／インターネット', note: s.wan.lineDesc });
    rowsDef.push({ key: 'edge', label: 'WANエッジ', note: s.router.model.model + (s.router.count > 1 ? ' ×2（冗長構成）' : '') });
    if (s.fw) rowsDef.push({ key: 'sec', label: 'セキュリティ', note: s.fw.model.model + (s.fw.count > 1 ? ' ×2（HA）' : '') });
    if (s.coreSw) rowsDef.push({ key: 'core', label: s.layers === 3 ? 'コア層' : 'コラプストコア', note: s.coreSw.model.model + ' ×' + s.coreSw.count });
    if (s.distSw) rowsDef.push({ key: 'dist', label: 'ディストリビューション層', note: s.distSw.model.model + ' ×' + s.distSw.count });
    if (s.accessSw) rowsDef.push({ key: 'access', label: 'アクセス層', note: s.accessSw.model.model + ' ×' + s.accessSw.count + '（' + s.accessSw.ports + 'ポート級）' });
    rowsDef.push({ key: 'edge2', label: '接続デバイス', note: '必要ポート ' + s.portDemand.toLocaleString() + '（予備率20%込み）' });

    var H = yTop + rowsDef.length * rowGap + 150;
    var siteTitle = (s.site.name === s.typeLabel) ? s.site.name : s.site.name + '（' + s.typeLabel + '）';
    var b = titleBlock(W, '拠点物理構成図　—　' + siteTitle + '　' + s.users.toLocaleString() + '名', model);

    // 層の帯とラベル
    rowsDef.forEach(function (rd, i) {
      var y = yTop + i * rowGap;
      if (i % 2 === 0) b += rect(24, y - 14, W - 48, rowGap - 6, { fill: S.band, stroke: 'none', r: 4 });
      b += txt(38, y + 14, rd.label, { size: 11.5, weight: 700, fill: S.accent });
      b += txt(38, y + 30, clip(rd.note, 26), { size: 9.5, fill: S.muted });
      b += txt(38, y + 44, rd.key === 'wan' ? ('帯域 ' + s.wan.bwLabel) : '', { size: 9.5, fill: S.faint });
    });

    var cx = (colX + W) / 2;   // 機器配置エリア中心
    function rowY(k) {
      for (var i = 0; i < rowsDef.length; i++) if (rowsDef[i].key === k) return yTop + i * rowGap;
      return yTop;
    }
    var placed = {};
    function place(key, items) {
      var y = rowY(key);
      var total = items.length;
      var span = Math.min(760, total * 150);
      var x0 = cx - span / 2 + (span / total) / 2;
      var pts = [];
      items.forEach(function (it, i) {
        var x = total === 1 ? cx : x0 + i * (span / total);
        b += global.Icons.render(it.icon, x - 26, y - 4, 52, ic);
        b += txt(x, y + 62, clip(it.title, 20), { size: 10, weight: 600, anchor: 'middle' });
        if (it.sub) b += txt(x, y + 75, clip(it.sub, 24), { size: 9, fill: S.muted, anchor: 'middle' });
        pts.push({ x: x, yTop: y - 4, yBot: y + 48 });
      });
      placed[key] = pts;
      return pts;
    }
    function connect(fromKey, toKey, o) {
      var a = placed[fromKey], c = placed[toKey];
      if (!a || !c) return;
      a.forEach(function (p) {
        c.forEach(function (q) {
          b += elbow(p.x, p.yBot, q.x, q.yTop, o || {});
        });
      });
    }

    /* WAN層 */
    var wanItems = [];
    if (r.wanType !== 'internetvpn') wanItems.push({ icon: 'wan-cloud', title: '閉域WAN網', sub: s.wan.bwLabel });
    wanItems.push({ icon: 'internet', title: 'インターネット', sub: r.lbo ? 'ローカルブレイクアウト' : 'バックアップ／SaaS' });
    place('wan', wanItems);

    /* エッジ */
    var edgeItems = [];
    for (var i = 0; i < s.router.count; i++) {
      edgeItems.push({
        icon: r.wanType === 'sdwan' ? 'router-sdwan' : (s.isCenter ? 'router-center' : 'router'),
        title: s.router.model.model, sub: s.router.count > 1 ? (i === 0 ? 'Active' : 'Standby') : s.wan.lineDesc.slice(0, 14)
      });
    }
    place('edge', edgeItems);
    connect('wan', 'edge');

    /* セキュリティ */
    if (s.fw) {
      var fwItems = [];
      for (var j = 0; j < s.fw.count; j++) fwItems.push({ icon: 'utm', title: s.fw.model.model, sub: s.fw.count > 1 ? 'HAペア' : 'UTM／NGFW' });
      place('sec', fwItems);
      connect('edge', 'sec');
    }

    /* コア */
    if (s.coreSw) {
      var coreItems = [];
      for (var m = 0; m < s.coreSw.count; m++) {
        coreItems.push({ icon: 'switch-core', title: s.coreSw.model.model, sub: s.coreSw.count > 1 ? '筐体冗長（スタック／VSX等）' : (s.layers === 3 ? 'コア' : 'コラプストコア') });
      }
      place('core', coreItems);
      connect(s.fw ? 'sec' : 'edge', 'core');
      if (s.coreSw.count > 1) b += line(placed.core[0].x + 30, rowY('core') + 20, placed.core[1].x - 30, rowY('core') + 20, { sw: 2.2, stroke: S.green });
    }

    /* ディストリ */
    if (s.distSw) {
      var dItems = [];
      var dShow = Math.min(s.distSw.count, 4);
      for (var d = 0; d < dShow; d++) {
        dItems.push({ icon: 'switch-dist', title: s.distSw.model.model, sub: (d === dShow - 1 && s.distSw.count > dShow) ? '他 ' + (s.distSw.count - dShow) + '台' : 'フロア／棟集約' });
      }
      place('dist', dItems);
      connect('core', 'dist');
    }

    /* アクセス */
    if (s.accessSw) {
      var aItems = [];
      var aShow = Math.min(s.accessSw.count, 5);
      for (var k2 = 0; k2 < aShow; k2++) {
        aItems.push({
          icon: r.voip || r.wlan ? 'switch-poe' : 'switch-access',
          title: s.accessSw.model.model,
          sub: (k2 === aShow - 1 && s.accessSw.count > aShow) ? '他 ' + (s.accessSw.count - aShow) + '台（計' + s.accessSw.count + '台）' : (s.accessSw.ports + 'ポート／PoE')
        });
      }
      place('access', aItems);
      connect(s.distSw ? 'dist' : (s.coreSw ? 'core' : (s.fw ? 'sec' : 'edge')), 'access');
    }

    /* 端末 */
    var ep = s.endpoints, epItems = [];
    if (ep.pc) epItems.push({ icon: 'pc', title: 'PC・クライアント', sub: ep.pc.toLocaleString() + '台（有線）' });
    if (ep.ap) epItems.push({ icon: 'ap', title: '無線AP', sub: ep.ap + '台／' + (r.wlanDensity === 'high' ? '高密度' : '標準密度') });
    if (ep.phones) epItems.push({ icon: 'phone', title: 'IP電話', sub: ep.phones.toLocaleString() + '台（専用ポート ' + ep.phonePorts + '）' });
    if (ep.printers) epItems.push({ icon: 'printer', title: '複合機', sub: ep.printers + '台' });
    if (ep.cameras) epItems.push({ icon: 'camera', title: 'カメラ／入退室', sub: ep.cameras + '台' });
    if (ep.ot) epItems.push({ icon: 'plc', title: '制御機器（OT）', sub: ep.ot + 'ポート／別VLAN' });
    if (ep.server && s.isCenter) epItems.push({ icon: 'server', title: 'サーバ', sub: ep.server + 'ポート' });
    place('edge2', epItems);
    connect(s.accessSw ? 'access' : 'edge', 'edge2', { dash: '3 3', sw: 1.1, stroke: S.wireDash });

    /* 補足ボックス */
    var by = H - 128;
    b += rect(24, by, W - 48, 74, { fill: S.band, stroke: S.bandLine });
    var notes = [
      'VLAN設計：業務／無線／IP電話／複合機／カメラ・入退室' + (CAT.SITE_TYPES[s.site.type].ot ? '／OT（制御系は物理または論理で分離）' : '') + '／管理　を分離',
      '認証：' + (r.dot1x ? '有線・無線とも 802.1X（' + CAT.VENDORS[r.vendor].nac + '）。認証失敗時はゲスト／隔離VLANへ' : 'MACアドレス認証またはポート固定（802.1X未採用）'),
      'ポート積算：端末 ' + s.endpointTotal.toLocaleString() + ' → 予備率20%込み ' + s.portDemand.toLocaleString() + ' ポート → ' +
        (s.accessSw ? s.accessSw.ports + 'ポート機 ' + s.accessSw.count + '台（アップリンク4ポート控除）' : 'アクセスSW不要')
    ];
    notes.forEach(function (t, i2) { b += txt(40, by + 22 + i2 * 18, t, { size: 10, fill: S.ink }); });

    return svgWrap(W, H, b);
  }

  /* ============================================================
     ③ マルチクラウド構成図
     ============================================================ */
  function renderCloud(model, opt) {
    var r = model.req, ic = { useOfficial: opt.useOfficial, vendor: r.vendor };
    var clouds = model.clouds;
    var boxW = 300, boxH = 236, gap = 26;
    var perRow = Math.min(Math.max(clouds.length, 1), 3);
    var rows = Math.ceil(Math.max(clouds.length, 1) / 3);

    var yOn = 110, onH = 250;
    var xOn = 36, onW = 262;
    var xHub = xOn + onW + 60, hubW = 150;
    var xCloud0 = xHub + hubW + 60;
    // クラウドボックス列の右端が収まるように図面幅を決める
    var W = Math.max(1120, xCloud0 + perRow * (boxW + gap) - gap + 36);
    var H = Math.max(yOn + onH, 110 + rows * (boxH + gap)) + 140;

    var b = titleBlock(W, 'マルチクラウド構成図', model);

    /* --- オンプレミス --- */
    b += rect(xOn, yOn, onW, onH, { fill: S.band, stroke: S.bandLine, sw: 1.6 });
    b += txt(xOn + 14, yOn + 22, 'オンプレミス', { size: 12, weight: 700 });
    var onItems = [];
    if (r.onpremDc) onItems.push({ icon: 'datacenter', t: 'データセンター', s2: '基幹システム・共有基盤' });
    onItems.push({ icon: 'hq', t: '本社／拠点', s2: r.sites.length + '拠点・' + r.employees.toLocaleString() + '名' });
    onItems.push({ icon: 'identity', t: 'ID基盤', s2: 'ディレクトリ連携／SSO' });
    onItems.forEach(function (it, i) {
      var y = yOn + 42 + i * 68;
      b += global.Icons.render(it.icon, xOn + 16, y, 44, ic);
      b += txt(xOn + 70, y + 20, it.t, { size: 11, weight: 600 });
      b += txt(xOn + 70, y + 35, clip(it.s2, 22), { size: 9.5, fill: S.muted });
    });

    /* --- 接続ハブ --- */
    var hubY = yOn + 60;
    var hasPrivate = clouds.some(function (c) { return c.connectType === 'private'; });
    var hasVpn = clouds.some(function (c) { return c.connectType === 'internet'; });
    var hubItems = [];
    if (hasPrivate) hubItems.push({ icon: 'private-link', t: '閉域接続サービス', s2: '専用線／キャリア閉域' });
    if (hasVpn) hubItems.push({ icon: 'internet', t: 'インターネット', s2: r.sase ? 'SASE経由' : 'IPsec VPN' });
    hubItems.forEach(function (it, i) {
      var y = hubY + i * 116;
      b += rect(xHub, y, hubW, 96, { stroke: S.accent, sw: 1.4 });
      b += global.Icons.render(it.icon, xHub + hubW / 2 - 22, y + 10, 44, ic);
      b += txt(xHub + hubW / 2, y + 70, it.t, { size: 10.5, weight: 700, anchor: 'middle' });
      b += txt(xHub + hubW / 2, y + 84, it.s2, { size: 9, fill: S.muted, anchor: 'middle' });
      b += line(xOn + onW, yOn + onH / 2, xHub, y + 48, { sw: 1.6, dash: it.icon === 'internet' ? '5 3' : null });
    });

    /* --- 各クラウド --- */
    var cloudCenters = [];
    clouds.forEach(function (c, i) {
      var col = i % 3, row = Math.floor(i / 3);
      var x = xCloud0 + col * (boxW + gap), y = 110 + row * (boxH + gap);
      var col2 = c.def.color;
      cloudCenters.push({ x: x, y: y, c: c });

      b += rect(x, y, boxW, boxH, { stroke: col2, sw: 1.8, fill: '#fff' });
      b += '<rect x="' + x + '" y="' + y + '" width="' + boxW + '" height="30" rx="6" fill="' + col2 + '" opacity=".10"/>';
      b += global.Icons.render('cloud-' + c.id, x + 6, y - 2, 34, ic);
      b += txt(x + 44, y + 20, c.def.full, { size: 12, weight: 700, fill: col2 });
      b += txt(x + boxW - 10, y + 20, c.roleLabel.split('（')[0], { size: 9.5, fill: S.muted, anchor: 'end' });

      // 接続ゲートウェイ
      b += rect(x + 12, y + 42, boxW - 24, 34, { fill: '#f8fafc', stroke: S.cardLine });
      b += global.Icons.render(c.connectType === 'private' ? 'private-link' : 'vpn-gw', x + 16, y + 42, 30, ic);
      b += txt(x + 52, y + 58, clip(c.connectName, 24), { size: 10, weight: 600 });
      b += txt(x + 52, y + 71, (c.connectLines > 1 ? '冗長2経路　' : '') + '／ ' + clip(c.hub, 22), { size: 9, fill: S.muted });

      // 論理ネットワーク
      b += txt(x + 14, y + 96, c.def.netUnit + '（管理単位：' + clip(c.def.account, 14) + '）', { size: 9.5, weight: 600, fill: S.muted });
      c.networks.forEach(function (n, k) {
        var ny = y + 106 + k * 40, nw = boxW - 28;
        b += rect(x + 14, ny, nw, 34, { fill: col2 + '0F', stroke: col2, sw: 1, dash: '3 2' });
        b += txt(x + 24, ny + 15, n + ' ' + c.def.netUnit, { size: 10, weight: 600 });
        b += txt(x + 24, ny + 28, k === 0 ? 'Web／AP／DB サブネット・可用性ゾーン分散' : '同一設計を踏襲', { size: 8.8, fill: S.muted });
        b += global.Icons.render(k === 0 ? 'vm-host' : 'database', x + nw - 16, ny + 4, 26, ic);
      });

      // ハブへの結線
      var hy = c.connectType === 'private' ? hubY + 48 : hubY + (hasPrivate ? 116 : 0) + 48;
      // ハブ → クラウド（横方向エルボ）
      b += '<path d="M' + (xHub + hubW) + ' ' + hy + ' H' + (xHub + hubW + 28) + ' V' + (y + 59) + ' H' + x + '" fill="none" stroke="' + col2 +
        '" stroke-width="1.7"' + (c.connectType === 'private' ? '' : ' stroke-dasharray="5 3"') + '/>';
    });

    /* --- クラウド間相互接続 --- */
    if (r.cloudMesh && clouds.length > 1) {
      for (var i2 = 0; i2 < cloudCenters.length - 1; i2++) {
        var a = cloudCenters[i2], c2 = cloudCenters[i2 + 1];
        if (a.y === c2.y) {
          b += line(a.x + boxW, a.y + boxH - 22, c2.x, c2.y + boxH - 22, { stroke: S.purple, sw: 1.6, dash: '6 3' });
        } else {
          b += '<path d="M' + (a.x + boxW / 2) + ' ' + (a.y + boxH) + ' V' + (c2.y - 12) + ' H' + (c2.x + boxW / 2) + ' V' + c2.y +
            '" fill="none" stroke="' + S.purple + '" stroke-width="1.6" stroke-dasharray="6 3"/>';
        }
      }
      b += txt(xCloud0, H - 116, '※ クラウド間相互接続：閉域接続サービスのクラウド間ルーティング、または各クラウドのVPN／ピアリングで実現', { size: 9.5, fill: S.purple });
    }

    /* --- 注記 --- */
    var ly2 = H - 92;
    b += legend(36, ly2, [
      { color: S.wire, text: '閉域接続（専用線）' },
      { color: S.wire, text: 'インターネット経由（IPsec VPN／SASE）', dash: '5 3' },
      { color: S.purple, text: 'クラウド間接続', dash: '6 3' }
    ]);
    b += txt(W - 36, ly2 + 6, '各クラウドのサービス名称は公式名称に準拠。図はランディングゾーンの一般形であり、', { size: 9.5, fill: S.faint, anchor: 'end' });
    b += txt(W - 36, ly2 + 21, 'アカウント／サブスクリプション分割方針、CIDR設計、共有サービスの置き場所は個別要件で決定します。', { size: 9.5, fill: S.faint, anchor: 'end' });

    return svgWrap(W, H, b);
  }

  global.Diagram = {
    wan: renderWan,
    site: renderSite,
    cloud: renderCloud
  };
})(window);
