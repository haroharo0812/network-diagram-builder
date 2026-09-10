/* ============================================================
   sizing.js  —  サイジングエンジン
   ------------------------------------------------------------
   企業規模（利用者数・業種・拠点構成）から、一般論に基づく
   物理ネットワーク構成／機器員数／WAN帯域を算出します。
   採用した係数はすべて POLICY_RULES に列挙し、
   「設計方針・根拠」タブで根拠として表示します。
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CATALOG;

  /* ---------- 設計係数（一般論。案件では実測値で置き換える前提） ---------- */
  var K = {
    sparePortRatio: 0.20,      // ポート予備率 20%
    uplinkReserve: 4,          // 48ポート機のうちアップリンク等に確保するポート数
    wiredRatioWithWlan: 0.65,  // 無線併用時の有線接続端末比率
    phoneOwnPortRatio: 0.2,    // IP電話のうち専用ポートを要する割合（残りはPCとデイジーチェーン）
    printerPerUsers: 50,       // 複合機 1台 / 50名
    cameraPerUsers: 40,        // ネットワークカメラ・入退室 1台 / 40名
    apDensityHigh: 1.5,        // 高密度時のAP増設係数
    concentration: 0.6,        // センタ拠点の集線係数（拠点合計帯域に対する比率）
    routerHeadroom: 1.5,       // ルータ選定時の性能余裕
    sessionsPerUser: 150,      // 1利用者あたりの同時NATセッション数（ルータ選定の判定に使用）
    accessPerDist: 8,          // ディストリビューション1台あたりの収容アクセスSW数
    layer3Threshold: 300,      // 3層構成に移行する拠点人数
    minimalThreshold: 30,      // ルータ＋アクセスSWのみとする拠点人数
    bwSteps: [100, 200, 300, 500, 1000, 2000, 5000, 10000]
  };

  /* ---------- 拠点自動生成ルール ---------- */
  /* [上限人数, [ {type, count, share} ... ] ] share は全社人数に対する1拠点あたりの比率 */
  var SITE_RULES = [
    { max: 50,    plan: [{ t: 'hq', n: 1, s: 1.00 }] },
    { max: 150,   plan: [{ t: 'hq', n: 1, s: 0.70 }, { t: 'branch_s', n: 2, s: 0.15 }] },
    { max: 500,   plan: [{ t: 'hq', n: 1, s: 0.50 }, { t: 'branch_m', n: 2, s: 0.15 }, { t: 'branch_s', n: 4, s: 0.05 }] },
    { max: 1500,  plan: [{ t: 'hq', n: 1, s: 0.35 }, { t: 'branch_l', n: 1, s: 0.15 }, { t: 'branch_m', n: 4, s: 0.07 }, { t: 'branch_s', n: 8, s: 0.028 }, { t: 'dc', n: 1, s: 0.00 }] },
    { max: 5000,  plan: [{ t: 'hq', n: 1, s: 0.25 }, { t: 'branch_l', n: 3, s: 0.10 }, { t: 'branch_m', n: 8, s: 0.035 }, { t: 'branch_s', n: 20, s: 0.008 }, { t: 'factory', n: 2, s: 0.04 }, { t: 'dc', n: 1, s: 0.00 }] },
    { max: 1e9,   plan: [{ t: 'hq', n: 1, s: 0.18 }, { t: 'branch_l', n: 6, s: 0.07 }, { t: 'branch_m', n: 15, s: 0.018 }, { t: 'branch_s', n: 40, s: 0.003 }, { t: 'factory', n: 4, s: 0.025 }, { t: 'warehouse', n: 3, s: 0.01 }, { t: 'dc', n: 2, s: 0.00 }] }
  ];

  var TYPE_LABEL_SEQ = {};
  function nextName(type) {
    var base = { hq: '本社', branch_l: '支社', branch_m: '支店', branch_s: '営業所', factory: '工場', warehouse: '物流センター', dc: 'データセンター' }[type] || '拠点';
    TYPE_LABEL_SEQ[type] = (TYPE_LABEL_SEQ[type] || 0) + 1;
    var n = TYPE_LABEL_SEQ[type];
    if (type === 'hq') return base;
    return base + String.fromCharCode(64 + n); // 支店A, 支店B ...
  }

  function autoSites(employees, industry) {
    TYPE_LABEL_SEQ = {};
    var rule = SITE_RULES.filter(function (r) { return employees <= r.max; })[0];
    var sites = [], id = 1;
    rule.plan.forEach(function (p) {
      for (var i = 0; i < p.n; i++) {
        var u = Math.max(p.t === 'dc' ? 0 : 3, Math.round(employees * p.s));
        sites.push({
          id: 'S' + (id++), name: nextName(p.t), type: p.t, users: u,
          // 同一タイプが多数ある場合、代表拠点のみ図面に個別描画する
          repr: i < 2
        });
      }
    });
    // 端数調整：合計が総利用者数に一致するよう本社で吸収
    var sum = sites.reduce(function (a, s) { return a + s.users; }, 0);
    var diff = employees - sum;
    sites[0].users = Math.max(1, sites[0].users + diff);
    return sites;
  }

  /* ---------- ユーティリティ ---------- */
  function stepBw(mbps) {
    for (var i = 0; i < K.bwSteps.length; i++) if (mbps <= K.bwSteps[i]) return K.bwSteps[i];
    return Math.ceil(mbps / 10000) * 10000;
  }
  function fmtBw(mbps) { return mbps >= 1000 ? (mbps / 1000) + 'Gbps' : mbps + 'Mbps'; }
  function pickTier(list, tier) {
    var sorted = list.slice().sort(function (a, b) { return a.tier - b.tier; });
    var hit = sorted.filter(function (d) { return d.tier >= tier; })[0];
    return hit || sorted[sorted.length - 1];
  }
  /**
   * 必要帯域（性能余裕込み）と必要トンネル数を満たす最小のルータを選ぶ。
   * WANがVPNベース（インターネットVPN／SD-WAN）の場合は、素のスループットではなく
   * IPsecスループットが律速となるため、公表値があればそちらで判定する。
   */
  function selectRouter(vendor, bw, isCenter, needTunnels, wanType, users) {
    var need = (isCenter ? bw * 2 : bw) * K.routerHeadroom;
    var vpn = (wanType === 'internetvpn' || wanType === 'sdwan');
    var needSessions = (users || 0) * K.sessionsPerUser;
    var sorted = vendor.routers.slice().sort(function (a, b) { return a.tier - b.tier; });
    return sorted.filter(function (r) {
      var perf = (vpn && r.ipsecMbps) ? r.ipsecMbps : r.mbps;
      if (perf < need) return false;
      if ((r.tunnelsMax || r.tunnels || 9999) < needTunnels) return false;
      // 公表値がある機種は同時NATセッション数でも判定する
      if (r.natSessions && r.natSessions < needSessions) return false;
      return true;
    })[0] || sorted[sorted.length - 1];
  }

  /* ---------- 拠点単位のサイジング ---------- */
  function computeSite(site, req, siteCount) {
    var ind = C.INDUSTRY[req.industry];
    var st = C.SITE_TYPES[site.type];
    var vendor = C.VENDORS[req.vendor];
    var users = Math.max(0, site.users | 0);
    var isCenter = (site.type === 'hq' || site.type === 'dc');

    /* --- 収容端末 --- */
    var wiredRatio = req.wlan ? K.wiredRatioWithWlan : 1.0;
    var pc = Math.ceil(users * ind.devicePerUser * wiredRatio);
    var phones = req.voip ? Math.ceil(users * 0.9) : 0;
    // IP電話はPCとのデイジーチェーン接続が一般的なため、専用ポートは一部のみ計上する
    var phonePorts = Math.ceil(phones * K.phoneOwnPortRatio);
    var printers = users > 0 ? Math.max(1, Math.ceil(users / K.printerPerUsers)) : 0;
    var cameras = Math.ceil(users / K.cameraPerUsers) + (st.dcFunc ? 4 : 2);
    var apCount = req.wlan && users > 0
      ? Math.max(1, Math.ceil(users / ind.apPerUser * (req.wlanDensity === 'high' ? K.apDensityHigh : 1)))
      : 0;
    var otPorts = st.ot ? Math.ceil(users * 0.8) + 12 : 0;
    var serverPorts = st.dcFunc ? (site.type === 'dc' ? 48 : 16) : 2;

    var endpointTotal = pc + phonePorts + printers + cameras + apCount + otPorts + serverPorts;
    var portDemand = Math.ceil(endpointTotal * (1 + K.sparePortRatio));

    /* --- アクセススイッチ --- */
    var swModel, swPorts, swCount;
    if (portDemand === 0) { swCount = 0; swPorts = 0; swModel = null; }
    else if (portDemand <= 40) {
      swPorts = 24; swCount = Math.ceil(portDemand / (24 - K.uplinkReserve));
      swModel = vendor.access[0];
    } else {
      swPorts = 48; swCount = Math.ceil(portDemand / (48 - K.uplinkReserve));
      swModel = pickTier(vendor.access, users >= 300 ? 2 : 1);
    }

    /* --- 階層構成 --- */
    var layers;
    if (users < K.minimalThreshold && !st.dcFunc) layers = 1;
    else if (users >= K.layer3Threshold || (st.layers3 && users >= 200)) layers = 3;
    else layers = 2;

    var redundant = (req.redundancy === 'device' || req.redundancy === 'full');
    // コアの筐体冗長は、センタ拠点または一定規模以上の拠点に限定する
    var coreCount = layers >= 2 ? ((redundant && (isCenter || users >= 200)) ? 2 : 1) : 0;
    var distCount = layers === 3 ? Math.max(2, Math.ceil(swCount / K.accessPerDist)) : 0;
    if (layers === 3 && !redundant) distCount = Math.max(1, Math.ceil(swCount / K.accessPerDist));

    // データセンターは収容人数によらず上位機種を採用する
    var coreTier = (site.type === 'dc') ? 3 : (users >= 1000 ? 3 : (users >= 300 ? 2 : 1));
    var coreModel = layers >= 2 ? pickTier(vendor.cores, coreTier) : null;
    var distModel = layers === 3 ? pickTier(vendor.dists, users >= 800 ? 2 : 1) : null;

    /* --- WAN帯域 --- */
    var bwRaw = users * ind.bwPerUser * C.CLOUD_USAGE[req.cloudUsage].bwFactor;
    var bw = stepBw(Math.max(100, Math.ceil(bwRaw)));

    /* --- 回線本数 --- */
    var lines = (req.redundancy === 'none') ? 1 : 2;
    if (req.redundancy === 'full' && isCenter) lines = 2;
    var lineDesc;
    if (req.wanType === 'ipvpn') lineDesc = lines > 1 ? '閉域網＋インターネット（バックアップ）' : '閉域網 1回線';
    else if (req.wanType === 'internetvpn') lineDesc = lines > 1 ? 'インターネット 2回線（キャリア分散）' : 'インターネット 1回線';
    else lineDesc = lines > 1 ? '閉域網＋インターネット（SD-WANでアクティブ／アクティブ）' : 'インターネット 1回線（SD-WAN）';

    /* --- ルータ／FW --- */
    var needTunnels = isCenter ? Math.max(8, siteCount * (lines > 1 ? 2 : 1)) : lines * 2;
    var router = selectRouter(vendor, bw, isCenter, needTunnels, req.wanType, users);
    var routerCount = (req.redundancy === 'device' || req.redundancy === 'full') && (isCenter || users >= 200) ? 2 : 1;

    var fw = null, fwCount = 0;
    if (req.utm && (isCenter || req.lbo)) {
      fw = pickTier(vendor.fw, isCenter ? 2 : 1);
      fwCount = (req.redundancy === 'full' || (req.redundancy === 'device' && isCenter)) ? 2 : 1;
    }

    /* --- 無線 --- */
    var apModel = apCount ? vendor.aps[0] : null;
    var wlcNeeded = apCount > 0 && req.wlanMgmt === 'controller' && isCenter;

    return {
      site: site, users: users, typeLabel: st.label, icon: st.icon,
      layers: layers, isCenter: isCenter,
      endpoints: { pc: pc, phones: phones, phonePorts: phonePorts, printers: printers, cameras: cameras, ap: apCount, ot: otPorts, server: serverPorts },
      endpointTotal: endpointTotal, portDemand: portDemand,
      accessSw: swModel ? { model: swModel, ports: swPorts, count: swCount } : null,
      distSw: distModel ? { model: distModel, count: distCount } : null,
      coreSw: coreModel ? { model: coreModel, count: coreCount } : null,
      router: { model: router, count: routerCount },
      fw: fw ? { model: fw, count: fwCount } : null,
      ap: apModel ? { model: apModel, count: apCount } : null,
      wlc: wlcNeeded ? vendor.wlc : null,
      wan: { bw: bw, bwLabel: fmtBw(bw), lines: lines, lineDesc: lineDesc, tunnels: needTunnels }
    };
  }

  /* ---------- クラウド設計 ---------- */
  function computeClouds(req) {
    return req.clouds.filter(function (c) { return c.enabled; }).map(function (c) {
      var def = C.CLOUDS[c.id];
      var priv = c.connect === 'private';
      return {
        id: c.id, def: def, role: c.role,
        connectType: priv ? 'private' : 'internet',
        connectName: priv ? def.privateConn : def.vpnConn,
        connectLines: priv && req.redundancy !== 'none' ? 2 : 1,
        hub: def.hub,
        networks: c.role === 'main' ? ['本番', 'ステージング', '共有サービス'] :
                  c.role === 'dr' ? ['DR'] : ['本番'],
        roleLabel: { main: '主系（基幹・業務システム）', sub: '副系（個別用途）', dr: 'DR／バックアップ' }[c.role]
      };
    });
  }

  /* ---------- 全体計算 ---------- */
  function computeAll(req) {
    var siteCount = req.sites.length;
    var sites = req.sites.map(function (s) { return computeSite(s, req, siteCount); });

    // センタ拠点のWAN帯域は拠点合計に集線係数を掛けて再算出
    var branchBw = sites.filter(function (r) { return !r.isCenter; })
                        .reduce(function (a, r) { return a + r.wan.bw; }, 0);
    var vendorDef = C.VENDORS[req.vendor];
    sites.forEach(function (r) {
      if (!r.isCenter) return;
      var need = Math.max(r.wan.bw, Math.ceil(branchBw * K.concentration));
      r.wan.bw = stepBw(need);
      r.wan.bwLabel = fmtBw(r.wan.bw);
      // 集線後の帯域でルータを再選定する（拠点単体の帯域では過小になるため）
      r.router.model = selectRouter(vendorDef, r.wan.bw, true, r.wan.tunnels, req.wanType, r.users);
    });

    var clouds = computeClouds(req);

    /* --- BOM 集計 --- */
    var bom = {};
    function add(cat, model, count, note, ref) {
      if (!model || !count) return;
      var key = cat + '|' + model;
      if (!bom[key]) bom[key] = { cat: cat, model: model, count: 0, note: note || '', ref: ref || null };
      bom[key].count += count;
    }
    sites.forEach(function (r) {
      add('WANルータ／SD-WANエッジ', r.router.model.model, r.router.count, r.router.model.note, r.router.model);
      if (r.fw) add('ファイアウォール／UTM', r.fw.model.model, r.fw.count, r.fw.model.note, r.fw.model);
      if (r.coreSw) add('コア／コラプストコアSW', r.coreSw.model.model, r.coreSw.count, r.coreSw.model.note, r.coreSw.model);
      if (r.distSw) add('ディストリビューションSW', r.distSw.model.model, r.distSw.count, r.distSw.model.note, r.distSw.model);
      if (r.accessSw) add('アクセスSW（' + r.accessSw.ports + 'ポート級）', r.accessSw.model.model, r.accessSw.count, r.accessSw.model.note, r.accessSw.model);
      if (r.ap) add('無線アクセスポイント', r.ap.model.model, r.ap.count, r.ap.model.note, r.ap.model);
      if (r.wlc) add('無線LANコントローラ', r.wlc.model, 1, r.wlc.note, r.wlc);
    });
    var vendor = C.VENDORS[req.vendor];
    if (req.dot1x) add('認証基盤（NAC／RADIUS）', vendor.nac, 1, '有線／無線 802.1X認証');
    add('運用管理', vendor.mgmt, 1, '構成管理・監視');

    var bomList = Object.keys(bom).map(function (k) { return bom[k]; });

    var totals = {
      employees: req.employees,
      sites: siteCount,
      users: sites.reduce(function (a, r) { return a + r.users; }, 0),
      ap: sites.reduce(function (a, r) { return a + (r.ap ? r.ap.count : 0); }, 0),
      accessSw: sites.reduce(function (a, r) { return a + (r.accessSw ? r.accessSw.count : 0); }, 0),
      ports: sites.reduce(function (a, r) { return a + r.portDemand; }, 0),
      routers: sites.reduce(function (a, r) { return a + r.router.count; }, 0),
      wanBw: sites.reduce(function (a, r) { return a + r.wan.bw; }, 0)
    };

    return { req: req, sites: sites, clouds: clouds, bom: bomList, totals: totals, K: K, fmtBw: fmtBw };
  }

  global.Sizing = {
    autoSites: autoSites,
    computeAll: computeAll,
    fmtBw: fmtBw,
    K: K
  };
})(window);
