/* ============================================================
   app.js  —  UI制御・出力
   ============================================================ */
(function (global) {
  'use strict';

  var CAT = global.CATALOG;
  var $ = function (id) { return document.getElementById(id); };
  var view = 'wan';
  var model = null;
  var sites = [];
  var clouds = Object.keys(CAT.CLOUDS).map(function (k, i) {
    return { id: k, enabled: i < 2, role: i === 0 ? 'main' : 'sub', connect: i === 0 ? 'private' : 'internet' };
  });

  /* ============ 拠点UI ============ */
  function renderSiteList() {
    var wrap = $('siteList');
    wrap.innerHTML = '';
    sites.forEach(function (s, idx) {
      var row = document.createElement('div');
      row.className = 'site-row';
      var opts = Object.keys(CAT.SITE_TYPES).map(function (k) {
        return '<option value="' + k + '"' + (k === s.type ? ' selected' : '') + '>' + CAT.SITE_TYPES[k].label + '</option>';
      }).join('');
      row.innerHTML =
        '<input class="site-name" type="text" value="' + s.name.replace(/"/g, '&quot;') + '">' +
        '<input class="site-users" type="number" min="0" step="1" value="' + s.users + '">' +
        '<button class="site-del" title="削除">×</button>' +
        '<select class="site-type">' + opts + '</select>';
      row.querySelector('.site-name').addEventListener('input', function (e) { s.name = e.target.value; refresh(); });
      row.querySelector('.site-users').addEventListener('input', function (e) { s.users = Math.max(0, parseInt(e.target.value || 0, 10)); refresh(); });
      row.querySelector('.site-type').addEventListener('change', function (e) { s.type = e.target.value; refresh(); });
      row.querySelector('.site-del').addEventListener('click', function () {
        if (sites.length <= 1) return;
        sites.splice(idx, 1); renderSiteList(); refresh();
      });
      wrap.appendChild(row);
    });
    var total = sites.reduce(function (a, s) { return a + s.users; }, 0);
    var emp = parseInt($('employees').value || 0, 10);
    $('siteSummary').textContent = '拠点 ' + sites.length + '　/　拠点収容人数 合計 ' + total.toLocaleString() + '名' +
      (Math.abs(total - emp) > Math.max(2, emp * 0.02) ? '（総利用者数 ' + emp.toLocaleString() + '名との差 ' + (total - emp).toLocaleString() + '名）' : '');
  }

  function autoSites() {
    var emp = Math.max(5, parseInt($('employees').value || 100, 10));
    sites = global.Sizing.autoSites(emp, $('industry').value);
    renderSiteList();
    refresh();
  }

  /* ============ クラウドUI ============ */
  function renderCloudList() {
    var wrap = $('cloudList');
    wrap.innerHTML = '';
    clouds.forEach(function (c) {
      var def = CAT.CLOUDS[c.id];
      var el = document.createElement('div');
      el.className = 'cloud-item' + (c.enabled ? '' : ' off');
      el.innerHTML =
        '<input type="checkbox"' + (c.enabled ? ' checked' : '') + '>' +
        '<span class="cname"><i class="swatch" style="background:' + def.color + '"></i>' + def.name + '</span>' +
        '<select class="c-connect">' +
        '<option value="internet"' + (c.connect === 'internet' ? ' selected' : '') + '>インターネット</option>' +
        '<option value="private"' + (c.connect === 'private' ? ' selected' : '') + '>専用線（閉域）</option>' +
        '</select>' +
        '<span></span>' +
        '<select class="c-role" style="grid-column:2/4">' +
        '<option value="main"' + (c.role === 'main' ? ' selected' : '') + '>主系（基幹・業務システム）</option>' +
        '<option value="sub"' + (c.role === 'sub' ? ' selected' : '') + '>副系（個別用途）</option>' +
        '<option value="dr"' + (c.role === 'dr' ? ' selected' : '') + '>DR／バックアップ</option>' +
        '</select>';
      el.querySelector('input').addEventListener('change', function (e) { c.enabled = e.target.checked; renderCloudList(); refresh(); });
      el.querySelector('.c-connect').addEventListener('change', function (e) { c.connect = e.target.value; refresh(); });
      el.querySelector('.c-role').addEventListener('change', function (e) { c.role = e.target.value; refresh(); });
      wrap.appendChild(el);
    });
  }

  /* ============ 状態収集 ============ */
  function readReq() {
    return {
      companyName: $('companyName').value || '　',
      employees: Math.max(5, parseInt($('employees').value || 100, 10)),
      industry: $('industry').value,
      cloudUsage: $('cloudUsage').value,
      vendor: $('vendor').value,
      wanType: $('wanType').value,
      redundancy: $('redundancy').value,
      lbo: $('lbo').checked,
      wlan: $('wlan').checked,
      wlanDensity: $('wlanDensity').value,
      wlanMgmt: $('wlanMgmt').value,
      voip: $('voip').checked,
      dot1x: $('dot1x').checked,
      utm: $('utm').checked,
      sase: $('sase').checked,
      onpremDc: $('onpremDc').checked,
      cloudMesh: $('cloudMesh').checked,
      iconSet: $('iconSet').value,
      sites: sites.map(function (s) { return { id: s.id, name: s.name, type: s.type, users: s.users }; }),
      clouds: clouds.map(function (c) { return { id: c.id, enabled: c.enabled, role: c.role, connect: c.connect }; })
    };
  }

  /* ============ 描画 ============ */
  function refresh() {
    var req = readReq();
    model = global.Sizing.computeAll(req);

    // 拠点セレクタ
    var sel = $('siteSelect'), cur = sel.value;
    sel.innerHTML = model.sites.map(function (r) {
      return '<option value="' + r.site.id + '">' + r.site.name + '（' + r.typeLabel + '・' + r.users.toLocaleString() + '名）</option>';
    }).join('');
    if (cur && model.sites.some(function (r) { return r.site.id === cur; })) sel.value = cur;

    $('siteSelectWrap').hidden = (view !== 'site');
    var useOfficial = req.iconSet === 'official' && global.Icons.hasPack();

    var dg = $('diagram'), tv = $('tableView'), pv = $('policyView');
    dg.hidden = tv.hidden = pv.hidden = true;

    if (view === 'wan') { dg.hidden = false; dg.innerHTML = global.Diagram.wan(model, { useOfficial: useOfficial }); }
    else if (view === 'site') { dg.hidden = false; dg.innerHTML = global.Diagram.site(model, { useOfficial: useOfficial, siteId: sel.value }); }
    else if (view === 'cloud') { dg.hidden = false; dg.innerHTML = global.Diagram.cloud(model, { useOfficial: useOfficial }); }
    else if (view === 'bom') { tv.hidden = false; tv.innerHTML = buildBomHtml(model); }
    else { pv.hidden = false; pv.innerHTML = buildPolicyHtml(model); }

    renderSiteListSummaryOnly();
  }
  function renderSiteListSummaryOnly() {
    var total = sites.reduce(function (a, s) { return a + s.users; }, 0);
    var emp = parseInt($('employees').value || 0, 10);
    $('siteSummary').textContent = '拠点 ' + sites.length + '　/　拠点収容人数 合計 ' + total.toLocaleString() + '名' +
      (Math.abs(total - emp) > Math.max(2, emp * 0.02) ? '（総利用者数 ' + emp.toLocaleString() + '名との差 ' + (total - emp).toLocaleString() + '名）' : '');
  }

  /* ============ BOM ============ */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function buildBomHtml(m) {
    var t = m.totals, r = m.req;
    var h = '<h2>機器一覧（BOM）と拠点別サイジング</h2>' +
      '<div class="sub">' + esc(r.companyName) + '　/　利用者 ' + t.employees.toLocaleString() + '名　/　拠点 ' + t.sites +
      '　/　主要ベンダー ' + CAT.VENDORS[r.vendor].name + '</div>';

    h += '<h3>全社サマリ</h3><table><tr>' +
      '<th>総利用者数</th><th>拠点数</th><th>収容ポート（予備20%込み）</th><th>アクセスSW</th><th>無線AP</th><th>WANルータ</th><th>WAN契約帯域 合計</th></tr><tr>' +
      '<td class="num">' + t.employees.toLocaleString() + '名</td>' +
      '<td class="num">' + t.sites + '</td>' +
      '<td class="num">' + t.ports.toLocaleString() + '</td>' +
      '<td class="num">' + t.accessSw + '台</td>' +
      '<td class="num">' + t.ap + '台</td>' +
      '<td class="num">' + t.routers + '台</td>' +
      '<td class="num">' + m.fmtBw(t.wanBw) + '</td></tr></table>';

    h += '<h3>機器一覧</h3><table><tr><th>区分</th><th>機種・サービス</th><th>数量</th><th>備考</th><th>根拠</th></tr>';
    m.bom.forEach(function (b) {
      var v = b.ref && b.ref.verified;
      h += '<tr><td>' + esc(b.cat) + '</td><td>' + esc(b.model) + '</td>' +
        '<td class="num">' + b.count + '</td><td>' + esc(b.note) + '</td>' +
        '<td>' + (v ? '<span class="tag v">公式確認済</span>' + (b.ref.url ? '<a href="' + b.ref.url + '" target="_blank" rel="noopener">仕様</a>' : '')
          : '<span class="tag g">要確認</span>') + '</td></tr>';
    });
    h += '</table><div class="sub" style="margin-top:8px">「要確認」は各社の製品位置づけに基づく候補選定です。型番・ポート数・性能値は最新カタログでの確認を前提とします。</div>';

    h += '<h3>拠点別サイジング</h3><table><tr>' +
      '<th>拠点</th><th>種別</th><th>人数</th><th>階層</th><th>端末計</th><th>必要ポート</th>' +
      '<th>アクセスSW</th><th>AP</th><th>WAN帯域</th><th>回線</th><th>WANルータ</th></tr>';
    m.sites.forEach(function (s) {
      h += '<tr><td>' + esc(s.site.name) + '</td><td>' + esc(s.typeLabel) + '</td>' +
        '<td class="num">' + s.users.toLocaleString() + '</td>' +
        '<td class="num">' + s.layers + '層</td>' +
        '<td class="num">' + s.endpointTotal.toLocaleString() + '</td>' +
        '<td class="num">' + s.portDemand.toLocaleString() + '</td>' +
        '<td class="num">' + (s.accessSw ? s.accessSw.count + '台(' + s.accessSw.ports + 'p)' : '—') + '</td>' +
        '<td class="num">' + (s.ap ? s.ap.count : 0) + '</td>' +
        '<td class="num">' + s.wan.bwLabel + '</td>' +
        '<td class="num">' + s.wan.lines + '</td>' +
        '<td>' + esc(s.router.model.model) + (s.router.count > 1 ? ' ×2' : '') + '</td></tr>';
    });
    h += '</table>';

    if (m.clouds.length) {
      h += '<h3>クラウド構成</h3><table><tr><th>クラウド</th><th>位置づけ</th><th>接続方式</th><th>経路</th><th>ハブ</th><th>ネットワーク単位</th><th>管理単位</th></tr>';
      m.clouds.forEach(function (c) {
        h += '<tr><td>' + esc(c.def.full) + '</td><td>' + esc(c.roleLabel) + '</td>' +
          '<td>' + esc(c.connectName) + '</td><td class="num">' + c.connectLines + '経路</td>' +
          '<td>' + esc(c.hub) + '</td><td>' + esc(c.def.netUnit) + '</td><td>' + esc(c.def.account) + '</td></tr>';
      });
      h += '</table>';
    }
    return h;
  }

  /* ============ 設計方針 ============ */
  function buildPolicyHtml(m) {
    var r = m.req, K = m.K, v = CAT.VENDORS[r.vendor], ind = CAT.INDUSTRY[r.industry];
    var h = '<h2>設計方針・算出根拠</h2>';

    h += '<div class="note">本アプリの出力は、入力された企業規模から<strong>一般論として妥当な範囲の構成</strong>を機械的に組み立てたものです。' +
      '実案件では、既存設備・棟内配線・回線契約・OT／制御系の要件・セキュリティポリシーの実測に基づく見直しが必要です。</div>';

    h += '<h3>1. 拠点構成の考え方</h3><ul>' +
      '<li>総利用者数 ' + r.employees.toLocaleString() + '名を、業種プロファイル「' + ind.label + '」の一般的な人員配分で ' + r.sites.length + '拠点に展開しています。</li>' +
      '<li>拠点人数 ' + K.layer3Threshold + '名以上、またはデータセンター機能を持つ拠点は<strong>3層（コア／ディストリビューション／アクセス）</strong>、' +
      'それ未満は<strong>2層（コラプストコア／アクセス）</strong>、' + K.minimalThreshold + '名未満は<strong>ルータ＋アクセスSW</strong>としています。</li>' +
      '<li>拠点タイプごとに収容デバイスの構成比が異なります（工場・倉庫は制御系ポートを別枠で加算）。</li>' +
      '<li>コア機器の筐体冗長は、センタ拠点または200名以上の拠点に限定しています。</li>' +
      '</ul>';

    h += '<h3>2. 収容ポート・機器員数の積算式</h3>' +
      '<table><tr><th>項目</th><th>算出式</th><th>採用値</th></tr>' +
      '<tr><td>有線端末</td><td>利用者数 × 端末係数 × 有線接続率</td><td>端末係数 ' + ind.devicePerUser + '／有線接続率 ' + (r.wlan ? K.wiredRatioWithWlan : 1.0) + '</td></tr>' +
      '<tr><td>IP電話</td><td>利用者数 × 0.9（うち専用ポートは × ' + K.phoneOwnPortRatio + '）</td><td>' + (r.voip ? 'PCとのデイジーチェーン接続を前提' : '対象外') + '</td></tr>' +
      '<tr><td>複合機</td><td>利用者数 ÷ ' + K.printerPerUsers + '（最低1台）</td><td>1台 / ' + K.printerPerUsers + '名</td></tr>' +
      '<tr><td>カメラ・入退室</td><td>利用者数 ÷ ' + K.cameraPerUsers + ' ＋ 拠点固定分</td><td>1台 / ' + K.cameraPerUsers + '名</td></tr>' +
      '<tr><td>無線AP</td><td>利用者数 ÷ AP収容人数 × 密度係数</td><td>1台 / ' + ind.apPerUser + '名' + (r.wlanDensity === 'high' ? '（高密度係数 ' + K.apDensityHigh + '）' : '') + '</td></tr>' +
      '<tr><td>必要ポート</td><td>端末合計 × (1 ＋ 予備率)</td><td>予備率 ' + (K.sparePortRatio * 100) + '%</td></tr>' +
      '<tr><td>アクセスSW台数</td><td>必要ポート ÷ (実装ポート − アップリンク控除)</td><td>アップリンク控除 ' + K.uplinkReserve + 'ポート</td></tr>' +
      '<tr><td>ディストリ台数</td><td>アクセスSW台数 ÷ ' + K.accessPerDist + '（3層時）</td><td>1台あたり ' + K.accessPerDist + '台収容</td></tr>' +
      '</table>' +
      '<p style="font-size:12px;color:#5a6a7d">※ AP台数は人数ベースの概算です。実設計では床面積・什器レイアウト・電波シミュレーションによる確定が必要です。</p>';

    h += '<h3>3. WAN帯域・回線</h3>' +
      '<table><tr><th>項目</th><th>算出式</th><th>採用値</th></tr>' +
      '<tr><td>拠点帯域</td><td>利用者数 × 1人あたり帯域 × クラウド利用度係数</td><td>' + ind.bwPerUser + ' Mbps/名 × ' + CAT.CLOUD_USAGE[r.cloudUsage].bwFactor + '</td></tr>' +
      '<tr><td>センタ帯域</td><td>拠点帯域合計 × 集線係数</td><td>集線係数 ' + K.concentration + '</td></tr>' +
      '<tr><td>契約帯域</td><td>算出値を一般的な契約メニューに丸め</td><td>' + K.bwSteps.map(function (b) { return b >= 1000 ? (b / 1000) + 'G' : b + 'M'; }).join(' / ') + '</td></tr>' +
      '<tr><td>ルータ選定</td><td>必要帯域 × 性能余裕 以上、かつ必要トンネル数を満たす最小機種</td><td>性能余裕 ' + K.routerHeadroom + '倍' +
        (r.wanType === 'ipvpn' ? '（NATスループットで判定）' : '（IPsecスループットで判定）') +
        '。同時NATセッション数 ' + K.sessionsPerUser + '／人でも判定</td></tr>' +
      '<tr><td>回線本数</td><td>冗長化レベルに応じて 1／2本</td><td>' + { none: '1本（冗長なし）', line: '2本（回線冗長）', device: '2本＋機器冗長', full: '2本＋全階層冗長' }[r.redundancy] + '</td></tr>' +
      '</table>';

    h += '<h3>4. 選定した物理ネットワーク（' + v.name + '）</h3><ul>' +
      '<li>WAN方式：' + { ipvpn: '閉域網（IP-VPN／広域イーサネット）。キャリア網内でVRF分離', internetvpn: 'インターネットVPN。IPsecでフルメッシュまたはハブ＆スポーク', sdwan: 'SD-WAN。閉域＋インターネットのハイブリッド、アプリケーション単位の経路制御' }[r.wanType] + '</li>' +
      '<li>インターネット出口：' + (r.lbo ? '拠点ローカルブレイクアウト（SaaS／クラウド宛は各拠点から直接）' : '本社／DC集約（全トラフィックをセンタ経由）') + '</li>' +
      '<li>境界防御：' + (r.utm ? 'UTM／次世代FWを設置' : 'UTM設置なし（クラウド側で防御）') + (r.sase ? '。加えてSASE／SWGでインターネット通信を検査' : '') + '</li>' +
      '<li>無線LAN：' + (r.wlan ? (r.wlanDensity === 'high' ? '高密度設計' : '標準密度設計') + '／管理方式 ' +
        { cloud: 'クラウド管理', controller: 'オンプレコントローラ', apbased: 'AP内蔵コントローラ・自律AP' }[r.wlanMgmt] : '構築対象外') + '</li>' +
      '<li>認証：' + (r.dot1x ? '有線・無線とも802.1X（' + v.nac + '）' : '802.1X未採用（MAC認証／ポート固定で運用）') + '</li>' +
      '<li>運用管理：' + v.mgmt + '</li>' +
      '</ul>';

    if (m.clouds.length) {
      h += '<h3>5. マルチクラウド構成</h3><ul>';
      m.clouds.forEach(function (c) {
        h += '<li><strong>' + esc(c.def.full) + '</strong>（' + c.roleLabel + '）：' +
          esc(c.connectName) + (c.connectLines > 1 ? '（冗長2経路）' : '') +
          ' で接続。ハブは ' + esc(c.hub) + '、ネットワーク単位は ' + esc(c.def.netUnit) + '、管理単位は ' + esc(c.def.account) + '。</li>';
      });
      h += '</ul><ul>' +
        '<li>クラウド間接続：' + (r.cloudMesh ? '実施（閉域接続サービスのクラウド間ルーティング、または各クラウドのVPN／ピアリング）' : '実施しない（各クラウドはオンプレ経由で疎通）') + '</li>' +
        '<li>オンプレDC：' + (r.onpremDc ? '維持（基幹システム・共有基盤を継続配置）' : '廃止／縮退を前提') + '</li>' +
        '<li>CIDR設計、アカウント／サブスクリプション分割、共有サービス（DNS・監視・ログ集約）の配置は、本アプリの出力範囲外です。</li>' +
        '</ul>';
    }

    h += '<h3>' + (m.clouds.length ? '6' : '5') + '. 公式アイコンの取得元とライセンス</h3>' +
      '<table><tr><th>提供元</th><th>区分</th><th>形式</th><th>ライセンス・利用条件</th></tr>';
    CAT.ICON_SOURCES.forEach(function (s) {
      h += '<tr><td><a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.name) + '</a></td>' +
        '<td>' + esc(s.kind) + '</td><td>' + esc(s.formats) + '</td><td>' + esc(s.license) + (s.note ? '<br><span style="color:#7a5a12">' + esc(s.note) + '</span>' : '') + '</td></tr>';
    });
    h += '</table>' +
      '<div class="note">各社の公式アイコンは「改変不可」を条件とする配布が一般的なため、本アプリには同梱していません。' +
      '<code>tools\\Get-OfficialIcons.ps1</code> を実行して取得・変換すると、内蔵アイコンから公式アイコンへ切り替えられます。' +
      '内蔵アイコンは本アプリ用に描き起こしたベンダー中立形状で、各社の意匠を模したものではありません。</div>';

    return h;
  }

  /* ============ エクスポート ============ */
  function currentSvgEl() { return $('diagram').querySelector('svg'); }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function fileBase() {
    var vname = { wan: '広域NW構成図', site: '拠点物理構成図', cloud: 'マルチクラウド構成図', bom: '機器一覧', policy: '設計方針' }[view];
    return (model ? model.req.companyName : 'network') + '_' + vname;
  }
  function exportSvg() {
    var el = currentSvgEl();
    if (!el) { alert('図が表示されているタブで実行してください。'); return; }
    var src = '<?xml version="1.0" encoding="UTF-8"?>\n' + el.outerHTML;
    download(new Blob([src], { type: 'image/svg+xml;charset=utf-8' }), fileBase() + '.svg');
  }
  function exportPng() {
    var el = currentSvgEl();
    if (!el) { alert('図が表示されているタブで実行してください。'); return; }
    var w = +el.getAttribute('width'), h = +el.getAttribute('height'), scale = 2;
    var src = new XMLSerializer().serializeToString(el);
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = w * scale; cv.height = h * scale;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(function (blob) { download(blob, fileBase() + '.png'); });
    };
    img.onerror = function () { alert('PNG変換に失敗しました。SVG保存をご利用ください。'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  }
  function exportCsv() {
    if (!model) return;
    var rows = [];
    rows.push(['■ 機器一覧']);
    rows.push(['区分', '機種・サービス', '数量', '備考', '根拠']);
    model.bom.forEach(function (b) {
      rows.push([b.cat, b.model, b.count, b.note, (b.ref && b.ref.verified) ? '公式確認済:' + (b.ref.url || '') : '要確認']);
    });
    rows.push([]);
    rows.push(['■ 拠点別サイジング']);
    rows.push(['拠点', '種別', '人数', '階層', '端末計', '必要ポート', 'アクセスSW台数', '実装ポート', 'AP台数', 'WAN帯域', '回線数', 'WANルータ', 'ルータ台数']);
    model.sites.forEach(function (s) {
      rows.push([s.site.name, s.typeLabel, s.users, s.layers + '層', s.endpointTotal, s.portDemand,
        s.accessSw ? s.accessSw.count : 0, s.accessSw ? s.accessSw.ports : 0,
        s.ap ? s.ap.count : 0, s.wan.bwLabel, s.wan.lines, s.router.model.model, s.router.count]);
    });
    rows.push([]);
    rows.push(['■ クラウド構成']);
    rows.push(['クラウド', '位置づけ', '接続方式', '経路数', 'ハブ', 'ネットワーク単位', '管理単位']);
    model.clouds.forEach(function (c) {
      rows.push([c.def.full, c.roleLabel, c.connectName, c.connectLines, c.hub, c.def.netUnit, c.def.account]);
    });
    var csv = rows.map(function (r) {
      return r.map(function (c) {
        c = String(c == null ? '' : c);
        return /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
      }).join(',');
    }).join('\r\n');
    // Excel での文字化け回避のため UTF-8 BOM を付与
    download(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), fileBase() + '.csv');
  }
  function saveJson() {
    download(new Blob([JSON.stringify(readReq(), null, 2)], { type: 'application/json' }),
      (model ? model.req.companyName : 'network') + '_要件.json');
  }
  function loadJson(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var r = JSON.parse(fr.result);
        ['companyName', 'employees', 'industry', 'cloudUsage', 'vendor', 'wanType', 'redundancy', 'wlanDensity', 'wlanMgmt', 'iconSet'].forEach(function (k) {
          if (r[k] !== undefined && $(k)) $(k).value = r[k];
        });
        ['lbo', 'wlan', 'voip', 'dot1x', 'utm', 'sase', 'onpremDc', 'cloudMesh'].forEach(function (k) {
          if (r[k] !== undefined && $(k)) $(k).checked = !!r[k];
        });
        if (r.sites && r.sites.length) sites = r.sites.map(function (s, i) { return { id: s.id || 'S' + (i + 1), name: s.name, type: s.type, users: s.users }; });
        if (r.clouds && r.clouds.length) clouds = r.clouds;
        renderSiteList(); renderCloudList(); syncWlanFields(); refresh();
      } catch (e) { alert('要件ファイルの読み込みに失敗しました：' + e.message); }
    };
    fr.readAsText(file);
  }

  /* ============ 初期化 ============ */
  function syncWlanFields() {
    var on = $('wlan').checked;
    $('wlanDensityField').style.display = on ? '' : 'none';
    $('wlanMgmtField').style.display = on ? '' : 'none';
  }
  function updatePackStatus() {
    var el = $('iconPackStatus');
    if (global.Icons.hasPack()) {
      var meta = global.Icons.packMeta() || {};
      var n = Object.keys(global.OFFICIAL_ICON_PACK.icons).length;
      el.className = 'pack-status ok';
      el.textContent = '公式アイコンパック検出：' + n + '点' + (meta.generated ? '（生成 ' + meta.generated + '）' : '');
    } else {
      el.className = 'pack-status ng';
      el.textContent = '公式アイコンパック未取得（内蔵アイコンで描画します）';
      $('iconSet').querySelector('option[value=official]').disabled = true;
    }
  }

  function init() {
    renderCloudList();
    autoSites();
    syncWlanFields();
    updatePackStatus();

    // 入力変更で再計算
    ['companyName', 'industry', 'cloudUsage', 'vendor', 'wanType', 'redundancy',
      'wlanDensity', 'wlanMgmt', 'iconSet'].forEach(function (id) {
      $(id).addEventListener('change', refresh);
      $(id).addEventListener('input', refresh);
    });
    ['lbo', 'voip', 'dot1x', 'utm', 'sase', 'onpremDc', 'cloudMesh'].forEach(function (id) {
      $(id).addEventListener('change', refresh);
    });
    $('wlan').addEventListener('change', function () { syncWlanFields(); refresh(); });
    $('employees').addEventListener('change', autoSites);
    $('industry').addEventListener('change', function () { /* 拠点は保持。係数のみ反映 */ });

    $('btnAutoSites').addEventListener('click', autoSites);
    $('btnAddSite').addEventListener('click', function () {
      sites.push({ id: 'S' + (sites.length + 1) + '_' + Date.now(), name: '新規拠点', type: 'branch_s', users: 20 });
      renderSiteList(); refresh();
    });

    // タブ
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.addEventListener('click', function () {
        document.querySelector('.tab.active').classList.remove('active');
        t.classList.add('active');
        view = t.dataset.view;
        refresh();
      });
    });
    $('siteSelect').addEventListener('change', refresh);

    // ズーム
    $('zoom').addEventListener('input', function (e) {
      var z = e.target.value;
      $('zoomOut').textContent = z + '%';
      $('diagram').style.transform = 'scale(' + (z / 100) + ')';
    });

    $('btnExportSvg').addEventListener('click', exportSvg);
    $('btnExportPng').addEventListener('click', exportPng);
    $('btnExportCsv').addEventListener('click', exportCsv);
    $('btnPrint').addEventListener('click', function () { window.print(); });
    $('btnSaveJson').addEventListener('click', saveJson);
    $('btnLoadJson').addEventListener('click', function () { $('fileJson').click(); });
    $('fileJson').addEventListener('change', function (e) { if (e.target.files[0]) loadJson(e.target.files[0]); });
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
