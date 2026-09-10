/* ============================================================
   icons.js  —  アイコンライブラリ
   ------------------------------------------------------------
   ・内蔵アイコンは本アプリ用に描き起こしたベンダー中立形状です。
     各社の公式アイコンは「改変禁止」条件での配布が一般的なため、
     再配布にあたる同梱は行わず、利用者が公式サイトから取得した
     ものを assets/icons/official-pack.js（tools\Get-OfficialIcons.ps1
     が生成）経由で差し替える方式にしています。
   ・すべて viewBox 0 0 64 64 を前提とした内部マークアップです。
   ============================================================ */
(function (global) {
  'use strict';

  var C = {
    ink: '#33475b',
    line: '#5a6f86',
    body: '#ffffff',
    router: '#2f6fed',
    switchg: '#1f9d76',
    fw: '#d9534f',
    wifi: '#7a5af5',
    server: '#64748b',
    endpoint: '#8a99ab',
    net: '#0e7490'
  };

  /* --- 描画ヘルパ --------------------------------------------------- */
  function chassis(c, h) {
    h = h || 20;
    var y = 32 - h / 2;
    return '<rect x="6" y="' + y + '" width="52" height="' + h + '" rx="3" ' +
      'fill="#fff" stroke="' + c + '" stroke-width="2.4"/>' +
      '<rect x="6" y="' + y + '" width="52" height="5" rx="3" fill="' + c + '" opacity=".15"/>';
  }
  function leds(c, y, n, x0, gap) {
    var s = '', i;
    x0 = x0 === undefined ? 11 : x0; gap = gap || 5.2; n = n || 8;
    for (i = 0; i < n; i++) {
      s += '<rect x="' + (x0 + i * gap) + '" y="' + y + '" width="3.2" height="3.2" rx="0.8" fill="' + c + '"/>';
    }
    return s;
  }
  function wifiArcs(c, cx, cy) {
    return '<path d="M' + (cx - 13) + ' ' + cy + ' a13 13 0 0 1 26 0" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M' + (cx - 8) + ' ' + (cy + 4) + ' a8 8 0 0 1 16 0" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="' + cx + '" cy="' + (cy + 9) + '" r="2.6" fill="' + c + '"/>';
  }
  function cloudPath(c, fill) {
    return '<path d="M16 44 a11 11 0 0 1 1.5-21.9 A14 14 0 0 1 44 20.5 a11.5 11.5 0 0 1 3 23.5 Z" ' +
      'fill="' + (fill || '#fff') + '" stroke="' + c + '" stroke-width="2.4" stroke-linejoin="round"/>';
  }
  function label(t, c, y) {
    return '<text x="32" y="' + (y || 41) + '" text-anchor="middle" font-size="11" font-weight="700" ' +
      'font-family="Segoe UI,sans-serif" fill="' + c + '">' + t + '</text>';
  }

  /* --- アイコン定義 -------------------------------------------------- */
  var ICONS = {

    /* ===== ルータ／WAN ===== */
    router: {
      label: 'ルータ',
      svg: chassis(C.router, 22) +
        '<path d="M20 28 h16 m0 0 l-4 -3.5 m4 3.5 l-4 3.5" stroke="' + C.router + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<path d="M44 36 h-16 m0 0 l4 3.5 m-4 -3.5 l4 -3.5" stroke="' + C.router + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
    },
    'router-sdwan': {
      label: 'SD-WANエッジ',
      svg: chassis(C.router, 22) + leds('#22c55e', 38, 7, 12, 5.6) +
        '<path d="M18 27 h12 m-3 -3 l3 3 l-3 3" stroke="' + C.router + '" stroke-width="1.9" fill="none" stroke-linecap="round"/>' +
        '<path d="M46 27 h-12 m3 -3 l-3 3 l3 3" stroke="' + C.router + '" stroke-width="1.9" fill="none" stroke-linecap="round"/>'
    },
    'router-center': {
      label: 'センタルータ',
      svg: '<rect x="6" y="18" width="52" height="12" rx="2.5" fill="#fff" stroke="' + C.router + '" stroke-width="2.2"/>' +
        '<rect x="6" y="34" width="52" height="12" rx="2.5" fill="#fff" stroke="' + C.router + '" stroke-width="2.2"/>' +
        leds(C.router, 22, 6, 12, 6) + leds(C.router, 38, 6, 12, 6)
    },

    /* ===== セキュリティ ===== */
    firewall: {
      label: 'ファイアウォール',
      svg: '<path d="M32 8 L54 16 v16 c0 12-9 20-22 24 C19 52 10 44 10 32 V16 Z" fill="#fff" stroke="' + C.fw + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M10 24 h44 M10 34 h44 M24 16 v8 M40 24 v10 M24 34 v12" stroke="' + C.fw + '" stroke-width="1.6" opacity=".75"/>'
    },
    utm: {
      label: 'UTM／次世代FW',
      svg: chassis(C.fw, 22) +
        '<path d="M32 22 l9 3.5 v6.5 c0 5-4 8.4-9 10 c-5-1.6-9-5-9-10 v-6.5 Z" fill="' + C.fw + '" opacity=".18" stroke="' + C.fw + '" stroke-width="1.8"/>'
    },
    proxy: {
      label: 'プロキシ／SWG',
      svg: chassis(C.fw, 20) +
        '<circle cx="32" cy="32" r="7" fill="none" stroke="' + C.fw + '" stroke-width="1.8"/>' +
        '<path d="M25 32 h14 M32 25 c3 4 3 10 0 14 M32 25 c-3 4 -3 10 0 14" stroke="' + C.fw + '" stroke-width="1.3" fill="none"/>'
    },
    loadbalancer: {
      label: 'ロードバランサ',
      svg: chassis(C.net, 20) +
        '<path d="M20 32 h8 M28 32 l8 -7 M28 32 l8 7 M36 25 h8 M36 39 h8" stroke="' + C.net + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
    },

    /* ===== スイッチ ===== */
    'switch-core': {
      label: 'コアスイッチ',
      svg: '<rect x="5" y="16" width="54" height="14" rx="2.5" fill="#fff" stroke="' + C.switchg + '" stroke-width="2.3"/>' +
        '<rect x="5" y="34" width="54" height="14" rx="2.5" fill="#fff" stroke="' + C.switchg + '" stroke-width="2.3"/>' +
        leds(C.switchg, 21, 8, 10, 5.6) + leds(C.switchg, 39, 8, 10, 5.6) +
        '<rect x="49" y="20" width="6" height="6" rx="1" fill="' + C.switchg + '"/>' +
        '<rect x="49" y="38" width="6" height="6" rx="1" fill="' + C.switchg + '"/>'
    },
    'switch-dist': {
      label: 'ディストリビューションSW',
      svg: chassis(C.switchg, 20) + leds(C.switchg, 27, 9, 10, 5.2) + leds(C.switchg, 34, 9, 10, 5.2)
    },
    'switch-access': {
      label: 'アクセススイッチ',
      svg: chassis(C.switchg, 16) + leds(C.switchg, 29, 10, 9, 4.9)
    },
    'switch-poe': {
      label: 'PoEスイッチ',
      svg: chassis(C.switchg, 16) + leds(C.switchg, 29, 10, 9, 4.9) +
        '<path d="M52 22 l-4 6 h3 l-3 6" stroke="#e3a008" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    'switch-l2': {
      label: 'L2スイッチ',
      svg: chassis(C.switchg, 14) + leds(C.switchg, 30, 10, 9, 4.9)
    },

    /* ===== 無線 ===== */
    ap: {
      label: '無線アクセスポイント',
      svg: '<ellipse cx="32" cy="42" rx="17" ry="6" fill="#fff" stroke="' + C.wifi + '" stroke-width="2.3"/>' +
        '<path d="M15 42 v-3 a17 6 0 0 1 34 0 v3" fill="#fff" stroke="' + C.wifi + '" stroke-width="2.3"/>' +
        wifiArcs(C.wifi, 32, 18).replace(/cy="27"/, 'cy="27"')
    },
    wlc: {
      label: '無線LANコントローラ',
      svg: chassis(C.wifi, 20) +
        '<path d="M22 34 a10 10 0 0 1 20 0" fill="none" stroke="' + C.wifi + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M26.5 34 a5.5 5.5 0 0 1 11 0" fill="none" stroke="' + C.wifi + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="32" cy="36" r="2.2" fill="' + C.wifi + '"/>'
    },

    /* ===== サーバ・DC ===== */
    server: {
      label: 'サーバ',
      svg: '<rect x="16" y="10" width="32" height="44" rx="3" fill="#fff" stroke="' + C.server + '" stroke-width="2.3"/>' +
        '<path d="M16 24 h32 M16 38 h32" stroke="' + C.server + '" stroke-width="1.8"/>' +
        '<circle cx="22" cy="17" r="2" fill="#22c55e"/><circle cx="22" cy="31" r="2" fill="#22c55e"/><circle cx="22" cy="45" r="2" fill="#22c55e"/>' +
        '<path d="M29 17 h14 M29 31 h14 M29 45 h14" stroke="' + C.server + '" stroke-width="1.6" opacity=".55"/>'
    },
    storage: {
      label: 'ストレージ',
      svg: '<ellipse cx="32" cy="16" rx="20" ry="6.5" fill="#fff" stroke="' + C.server + '" stroke-width="2.3"/>' +
        '<path d="M12 16 v32 a20 6.5 0 0 0 40 0 V16" fill="#fff" stroke="' + C.server + '" stroke-width="2.3"/>' +
        '<path d="M12 27 a20 6.5 0 0 0 40 0 M12 38 a20 6.5 0 0 0 40 0" fill="none" stroke="' + C.server + '" stroke-width="1.6" opacity=".6"/>'
    },
    'vm-host': {
      label: '仮想化基盤',
      svg: '<rect x="8" y="14" width="48" height="36" rx="3.5" fill="#fff" stroke="' + C.server + '" stroke-width="2.3"/>' +
        '<rect x="14" y="20" width="15" height="10" rx="1.5" fill="' + C.server + '" opacity=".25"/>' +
        '<rect x="33" y="20" width="15" height="10" rx="1.5" fill="' + C.server + '" opacity=".25"/>' +
        '<rect x="14" y="34" width="15" height="10" rx="1.5" fill="' + C.server + '" opacity=".25"/>' +
        '<rect x="33" y="34" width="15" height="10" rx="1.5" fill="' + C.server + '" opacity=".25"/>'
    },
    database: {
      label: 'データベース',
      svg: '<ellipse cx="32" cy="18" rx="18" ry="6" fill="#fff" stroke="' + C.net + '" stroke-width="2.3"/>' +
        '<path d="M14 18 v28 a18 6 0 0 0 36 0 V18" fill="#fff" stroke="' + C.net + '" stroke-width="2.3"/>' +
        '<path d="M14 30 a18 6 0 0 0 36 0" fill="none" stroke="' + C.net + '" stroke-width="1.6" opacity=".6"/>'
    },
    backup: {
      label: 'バックアップ',
      svg: '<rect x="10" y="18" width="44" height="30" rx="3" fill="#fff" stroke="' + C.server + '" stroke-width="2.3"/>' +
        '<path d="M32 24 a9 9 0 1 0 8.6 11.6" fill="none" stroke="' + C.server + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M32 19 v10 l6-5 z" fill="' + C.server + '"/>'
    },

    /* ===== 端末 ===== */
    pc: {
      label: 'PC',
      svg: '<rect x="8" y="14" width="48" height="30" rx="2.5" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.3"/>' +
        '<rect x="12" y="18" width="40" height="22" fill="' + C.endpoint + '" opacity=".16"/>' +
        '<path d="M22 50 h20 M32 44 v6" stroke="' + C.endpoint + '" stroke-width="2.3" stroke-linecap="round"/>'
    },
    phone: {
      label: 'IP電話',
      svg: '<path d="M12 40 l6-16 h28 l6 16 z" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="8" y="40" width="48" height="10" rx="2.5" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2"/>' +
        '<rect x="22" y="27" width="20" height="9" rx="1.5" fill="' + C.endpoint + '" opacity=".2"/>'
    },
    printer: {
      label: '複合機',
      svg: '<rect x="12" y="12" width="40" height="12" rx="1.5" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2"/>' +
        '<rect x="8" y="24" width="48" height="18" rx="2.5" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2"/>' +
        '<rect x="16" y="42" width="32" height="10" rx="1.5" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2"/>' +
        '<circle cx="47" cy="31" r="2.2" fill="#22c55e"/>'
    },
    camera: {
      label: 'ネットワークカメラ',
      svg: '<path d="M10 24 h28 l10 6 v6 l-10 6 H10 z" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<circle cx="22" cy="33" r="5" fill="' + C.endpoint + '" opacity=".3"/>' +
        '<path d="M24 42 v10 M16 52 h16" stroke="' + C.endpoint + '" stroke-width="2.2" stroke-linecap="round"/>'
    },
    mobile: {
      label: 'モバイル端末',
      svg: '<rect x="20" y="8" width="24" height="48" rx="4" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.3"/>' +
        '<rect x="24" y="14" width="16" height="32" fill="' + C.endpoint + '" opacity=".16"/>' +
        '<circle cx="32" cy="51" r="2" fill="' + C.endpoint + '"/>'
    },
    plc: {
      label: '制御機器（OT）',
      svg: '<rect x="10" y="18" width="44" height="28" rx="2.5" fill="#fff" stroke="#b45309" stroke-width="2.3"/>' +
        '<path d="M22 18 v28 M34 18 v28 M46 18 v28" stroke="#b45309" stroke-width="1.5" opacity=".6"/>' +
        leds('#b45309', 22, 3, 13, 4).replace(/x="13"/, 'x="13"')
    },

    /* ===== 網／クラウド ===== */
    internet: {
      label: 'インターネット',
      svg: '<circle cx="32" cy="32" r="21" fill="#fff" stroke="' + C.net + '" stroke-width="2.3"/>' +
        '<ellipse cx="32" cy="32" rx="9" ry="21" fill="none" stroke="' + C.net + '" stroke-width="1.6"/>' +
        '<path d="M11 32 h42 M14 22 h36 M14 42 h36" stroke="' + C.net + '" stroke-width="1.6"/>'
    },
    'wan-cloud': {
      label: '閉域WAN網',
      svg: cloudPath(C.net) +
        '<path d="M20 34 h24 M26 29 h12 M24 39 h16" stroke="' + C.net + '" stroke-width="1.6" opacity=".7"/>'
    },
    'sdwan-cloud': {
      label: 'SD-WANオーバーレイ',
      svg: cloudPath(C.router) +
        '<circle cx="22" cy="34" r="2.6" fill="' + C.router + '"/><circle cx="42" cy="34" r="2.6" fill="' + C.router + '"/>' +
        '<circle cx="32" cy="26" r="2.6" fill="' + C.router + '"/><circle cx="32" cy="42" r="2.6" fill="' + C.router + '"/>' +
        '<path d="M22 34 L32 26 L42 34 L32 42 Z M22 34 h20" fill="none" stroke="' + C.router + '" stroke-width="1.5" stroke-dasharray="3 2"/>'
    },
    'vpn-gw': {
      label: 'VPNゲートウェイ',
      svg: chassis(C.router, 20) +
        '<path d="M26 30 v-3 a6 6 0 0 1 12 0 v3" fill="none" stroke="' + C.router + '" stroke-width="2"/>' +
        '<rect x="24" y="30" width="16" height="11" rx="2" fill="' + C.router + '" opacity=".22" stroke="' + C.router + '" stroke-width="1.6"/>'
    },
    'private-link': {
      label: '閉域接続サービス',
      svg: '<rect x="6" y="22" width="52" height="20" rx="10" fill="#fff" stroke="' + C.net + '" stroke-width="2.3"/>' +
        '<path d="M14 32 h36" stroke="' + C.net + '" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<circle cx="14" cy="32" r="3.4" fill="' + C.net + '"/><circle cx="50" cy="32" r="3.4" fill="' + C.net + '"/>'
    },

    /* ===== 拠点 ===== */
    hq: {
      label: '本社',
      svg: '<path d="M14 54 V16 l18-8 l18 8 v38 z" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<rect x="20" y="22" width="7" height="7" fill="' + C.ink + '" opacity=".3"/><rect x="30" y="22" width="7" height="7" fill="' + C.ink + '" opacity=".3"/><rect x="40" y="22" width="7" height="7" fill="' + C.ink + '" opacity=".3"/>' +
        '<rect x="20" y="33" width="7" height="7" fill="' + C.ink + '" opacity=".3"/><rect x="40" y="33" width="7" height="7" fill="' + C.ink + '" opacity=".3"/>' +
        '<rect x="28" y="43" width="9" height="11" fill="' + C.ink + '" opacity=".45"/>'
    },
    branch: {
      label: '拠点',
      svg: '<path d="M12 54 V24 h40 v30 z" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<path d="M8 24 L32 10 L56 24" fill="none" stroke="' + C.ink + '" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<rect x="18" y="31" width="8" height="7" fill="' + C.ink + '" opacity=".3"/><rect x="38" y="31" width="8" height="7" fill="' + C.ink + '" opacity=".3"/>' +
        '<rect x="27" y="43" width="10" height="11" fill="' + C.ink + '" opacity=".45"/>'
    },
    factory: {
      label: '工場',
      svg: '<path d="M8 54 V32 l14 8 V32 l14 8 V22 h20 v32 z" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<rect x="42" y="12" width="6" height="12" fill="' + C.ink + '" opacity=".45"/>' +
        '<rect x="42" y="42" width="10" height="12" fill="' + C.ink + '" opacity=".3"/>'
    },
    warehouse: {
      label: '倉庫・物流',
      svg: '<path d="M8 54 V26 L32 12 L56 26 v28 z" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<rect x="22" y="36" width="20" height="18" fill="' + C.ink + '" opacity=".3"/>'
    },
    shop: {
      label: '店舗',
      svg: '<path d="M10 26 h44 v28 H10 z" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3"/>' +
        '<path d="M8 26 l4-10 h40 l4 10 z" fill="' + C.ink + '" opacity=".25" stroke="' + C.ink + '" stroke-width="2"/>' +
        '<rect x="18" y="34" width="12" height="20" fill="' + C.ink + '" opacity=".35"/><rect x="36" y="34" width="10" height="10" fill="' + C.ink + '" opacity=".2"/>'
    },
    datacenter: {
      label: 'データセンター',
      svg: '<rect x="8" y="12" width="48" height="40" rx="3" fill="#fff" stroke="' + C.ink + '" stroke-width="2.3"/>' +
        '<rect x="14" y="18" width="16" height="28" rx="1.5" fill="' + C.ink + '" opacity=".16" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<rect x="34" y="18" width="16" height="28" rx="1.5" fill="' + C.ink + '" opacity=".16" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<path d="M17 24 h10 M17 30 h10 M17 36 h10 M37 24 h10 M37 30 h10 M37 36 h10" stroke="' + C.ink + '" stroke-width="1.4" opacity=".7"/>'
    },
    users: {
      label: '利用者',
      svg: '<circle cx="32" cy="22" r="9" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.3"/>' +
        '<path d="M14 52 a18 18 0 0 1 36 0" fill="#fff" stroke="' + C.endpoint + '" stroke-width="2.3"/>'
    },
    monitor: {
      label: '監視・運用',
      svg: '<circle cx="30" cy="30" r="14" fill="#fff" stroke="' + C.net + '" stroke-width="2.3"/>' +
        '<path d="M40 40 l12 12" stroke="' + C.net + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M22 32 l5 -6 l5 8 l5 -10 l4 8" fill="none" stroke="' + C.net + '" stroke-width="1.8" stroke-linejoin="round"/>'
    },
    identity: {
      label: 'ID基盤',
      svg: '<circle cx="24" cy="26" r="9" fill="none" stroke="' + C.router + '" stroke-width="2.4"/>' +
        '<path d="M31 32 L50 51 l-5 5 l-4 -4 l-4 4 l-4 -4" fill="none" stroke="' + C.router + '" stroke-width="2.4" stroke-linejoin="round"/>'
    }
  };

  /* --- クラウド事業者アイコン ---------------------------------------
     公式ロゴは同梱せず、ブランド色＋略称による中立表現とします。
     公式アイコンパック取得後は自動的に差し替わります。            */
  var CLOUD_BRAND = {
    aws: { short: 'AWS', color: '#FF9900' },
    azure: { short: 'Azure', color: '#0078D4' },
    gcp: { short: 'GCP', color: '#4285F4' },
    oci: { short: 'OCI', color: '#C74634' },
    fjcloud: { short: 'FJcloud', color: '#C7000B' }
  };
  Object.keys(CLOUD_BRAND).forEach(function (k) {
    var b = CLOUD_BRAND[k];
    ICONS['cloud-' + k] = {
      label: b.short,
      svg: cloudPath(b.color, b.color + '1A') + label(b.short, b.color, 40)
    };
  });

  /* --- 公式パック解決 ------------------------------------------------ */
  function packEntry(id, vendorKey) {
    var pack = global.OFFICIAL_ICON_PACK;
    if (!pack || !pack.icons) return null;
    if (vendorKey && pack.icons[vendorKey + ':' + id]) return pack.icons[vendorKey + ':' + id];
    return pack.icons[id] || null;
  }

  var Icons = {
    C: C,
    CLOUD_BRAND: CLOUD_BRAND,
    list: function () { return Object.keys(ICONS); },
    labelOf: function (id) { return ICONS[id] ? ICONS[id].label : id; },
    hasPack: function () {
      var p = global.OFFICIAL_ICON_PACK;
      return !!(p && p.icons && Object.keys(p.icons).length);
    },
    packMeta: function () {
      var p = global.OFFICIAL_ICON_PACK;
      return p && p.meta ? p.meta : null;
    },
    /**
     * アイコンを 64x64 基準で描画する。
     * @param {string} id      アイコンID
     * @param {number} x,y     左上座標
     * @param {number} size    描画サイズ(px)
     * @param {object} opt     { vendor:'cisco'|'yamaha'|'aruba', useOfficial:bool }
     */
    render: function (id, x, y, size, opt) {
      opt = opt || {};
      var s = (size || 48) / 64;
      if (opt.useOfficial) {
        var uri = packEntry(id, opt.vendor);
        if (uri) {
          return '<image x="' + x + '" y="' + y + '" width="' + size + '" height="' + size +
            '" href="' + uri + '" preserveAspectRatio="xMidYMid meet"/>';
        }
      }
      var def = ICONS[id] || ICONS.server;
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s.toFixed(4) + ')">' + def.svg + '</g>';
    }
  };

  global.Icons = Icons;
})(window);
