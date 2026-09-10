/* ============================================================
   catalog.js  —  機器／クラウドの参照カタログ
   ------------------------------------------------------------
   verified:true  … ベンダー公式ページで数値を確認済み（url 参照）
   verified:false … 位置づけのみ公式準拠。型番・ポート数・性能値は
                    最新カタログでの確認が必要（一般論の目安として使用）
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- ネットワーク機器カタログ ---------- */
  var VENDORS = {

    /* ================= Cisco ================= */
    cisco: {
      name: 'Cisco',
      site: 'https://www.cisco.com/',
      mgmt: 'Cisco Catalyst Center／Cisco Catalyst SD-WAN Manager（Meraki構成の場合は Meraki ダッシュボード）',
      nac: 'Cisco Identity Services Engine (ISE)',
      routers: [
        { model: 'Catalyst 8200 シリーズ', tier: 1, mbps: 1000, tunnels: 100,
          note: '小～中規模拠点向け。SD-WAN／SD-Routing統合（位置づけは公式データシート準拠。性能値は要確認）', verified: false,
          url: 'https://www.cisco.com/c/en/us/products/collateral/routers/catalyst-8200-series-edge-platforms/nb-06-cat8200-series-edge-plat-ds-cte-en.html' },
        { model: 'Catalyst 8300 シリーズ', tier: 2, mbps: 5000, tunnels: 500,
          note: '中～大規模拠点向け。高いWAN IPsec性能（位置づけは公式データシート準拠。性能値は要確認）', verified: false,
          url: 'https://www.cisco.com/c/en/us/products/collateral/routers/catalyst-8300-series-edge-platforms/datasheet-c78-744088.html' },
        { model: 'Catalyst 8500 シリーズ', tier: 3, mbps: 20000, tunnels: 4000,
          note: 'DC／集約拠点のヘッドエンド用。多数トンネル終端', verified: false,
          url: 'https://www.cisco.com/c/en/us/products/routers/catalyst-8500-series-edge-platforms/index.html' }
      ],
      cores: [
        { model: 'Catalyst 9300 シリーズ（スタック）', tier: 1, note: 'コラプストコア兼用。中小拠点向け', verified: false },
        { model: 'Catalyst 9500 シリーズ', tier: 2, note: '固定構成コア。StackWise Virtualで冗長化', verified: false },
        { model: 'Catalyst 9600 シリーズ', tier: 3, note: 'モジュラー型コア。大規模キャンパス向け', verified: false }
      ],
      dists: [
        { model: 'Catalyst 9300 シリーズ', tier: 1, note: 'フロア集約／小規模ディストリビューション', verified: false },
        { model: 'Catalyst 9400 シリーズ', tier: 2, note: 'モジュラー型。棟／フロア集約', verified: false }
      ],
      access: [
        { model: 'Catalyst 9200 シリーズ', tier: 1, ports: 48, poe: true, note: 'アクセス層標準機。24/48ポート', verified: false },
        { model: 'Catalyst 9300 シリーズ', tier: 2, ports: 48, poe: true, note: 'マルチギガ／高PoE要件のアクセス層', verified: false }
      ],
      aps: [
        { model: 'Catalyst 9100 シリーズ AP', note: 'Wi-Fi 6/6E/7対応の屋内AP', verified: false },
        { model: 'Meraki MR／CW シリーズ', note: 'クラウド管理型AP', verified: false }
      ],
      wlc: { model: 'Catalyst 9800 シリーズ WLC（9800-L／9800-40／9800-CL）', note: '拠点規模に応じて筐体／仮想を選択', verified: false },
      fw: [
        { model: 'Secure Firewall 1000 シリーズ', tier: 1, note: '拠点向け次世代FW', verified: false },
        { model: 'Secure Firewall 3100 シリーズ', tier: 2, note: '本社・DC向け次世代FW', verified: false }
      ]
    },

    /* ================= YAMAHA ================= */
    yamaha: {
      name: 'YAMAHA',
      site: 'https://network.yamaha.com/',
      mgmt: 'YNO（Yamaha Network Organizer）／LANマップ',
      nac: '外部RADIUS（Windows NPS等）と組み合わせて 802.1X を構成',
      routers: [
        { model: 'RTX830', tier: 1, mbps: 2000, ipsecMbps: 1000, tunnels: 20, tunnelsMax: 100, natSessions: 65534,
          ports: 'LAN 4ポート（L2SW）＋WAN 1ポート（すべて1000BASE-T）',
          note: '小規模拠点向けギガアクセスVPNルーター。NAT 最大2.0Gbit/s、IPsec 最大1.0Gbit/s', verified: true,
          url: 'https://network.yamaha.com/products/routers/rtx830/spec' },
        { model: 'RTX1300', tier: 2, mbps: 9900, ipsecMbps: 3800, tunnels: 100, tunnelsMax: 1100, natSessions: 250000,
          ports: 'LAN1 8ポート(1G)／LAN2・LAN3 各1ポート(最大10GBASE-T)／SFP+ 2スロット',
          note: '中規模拠点向け。最大9.9Gbit/s、IPsec(AES+SHA1) 最大3.8Gbit/s。センタルータ用途も可', verified: true,
          url: 'https://network.yamaha.com/products/routers/rtx1300/spec' },
        { model: 'RTX3510', tier: 3, mbps: 9900, tunnels: 1000, tunnelsMax: 3000, natSessions: 500000,
          ports: 'LAN1 4／LAN2 4／LAN3 1／LAN4 1ポート＋SFP+ 2スロット',
          note: '大規模拠点・多拠点センタ向け。IPsec 1,000本（拡張時 最大3,000本）', verified: true,
          url: 'https://network.yamaha.com/products/routers/rtx3510/spec' }
      ],
      cores: [
        { model: 'SWX3220 シリーズ', tier: 2, note: 'コラプストコア／集約層。10G対応', verified: false },
        { model: 'SWX3100 シリーズ', tier: 1, note: '中小規模のコラプストコア', verified: false }
      ],
      dists: [
        { model: 'SWX3100 シリーズ', tier: 1, note: 'フロア集約', verified: false },
        { model: 'SWX3220 シリーズ', tier: 2, note: '棟／フロア集約（10Gアップリンク）', verified: false }
      ],
      access: [
        { model: 'SWX2220／SWX2220P シリーズ', tier: 1, ports: 24, poe: true, note: 'スマートL2。PoE給電対応（型番によりポート数が異なる）', verified: false },
        { model: 'SWX2320 シリーズ', tier: 2, ports: 24, poe: false, note: 'マルチギガ対応アクセス層', verified: false }
      ],
      aps: [
        { model: 'WLX シリーズ（WLX222／WLX322／WLX413 等）', note: '拠点規模と同時接続数で機種選定。クラスタ管理対応', verified: false }
      ],
      wlc: { model: 'WLXシリーズのコントローラ機能／YNOによるクラウド管理', note: '専用コントローラ筐体は不要な構成が一般的', verified: false },
      fw: [
        { model: 'FWX120', tier: 1, note: '小規模拠点向けファイアウォール', verified: false },
        { model: 'UTX100／UTX200', tier: 2, note: 'UTM。拠点のインターネット出口に設置', verified: false }
      ]
    },

    /* ================= HPE Aruba Networking ================= */
    aruba: {
      name: 'HPE Aruba Networking',
      site: 'https://www.arubanetworks.com/',
      mgmt: 'HPE Aruba Networking Central（クラウド管理）',
      nac: 'HPE Aruba Networking ClearPass Policy Manager',
      routers: [
        { model: 'Branch Gateway 9004', tier: 1, mbps: 1000, tunnels: 64, note: '小規模拠点向けゲートウェイ', verified: false },
        { model: 'Branch Gateway 9012', tier: 2, mbps: 4000, tunnels: 256, note: '中規模拠点向けゲートウェイ', verified: false },
        { model: 'EdgeConnect SD-WAN（EC-XS／EC-M／EC-L）', tier: 3, mbps: 10000, tunnels: 2000, note: 'SD-WAN専用アプライアンス。拠点～DCまでモデル展開', verified: false }
      ],
      cores: [
        { model: 'CX 8325 シリーズ', tier: 2, note: '10/25/100G対応コア。VSXで冗長化', verified: false },
        { model: 'CX 8360 シリーズ', tier: 3, note: '大規模コア／DCスパイン', verified: false },
        { model: 'CX 6400 シリーズ', tier: 1, note: 'モジュラー型コア／集約', verified: false }
      ],
      dists: [
        { model: 'CX 6300 シリーズ', tier: 1, note: 'VSFスタック対応の集約／アクセス兼用', verified: false,
          url: 'https://www.hpe.com/psnow/doc/a00085162enw' },
        { model: 'CX 6400 シリーズ', tier: 2, note: 'モジュラー型集約', verified: false }
      ],
      access: [
        { model: 'CX 6200 シリーズ', tier: 1, ports: 48, poe: true, note: 'アクセス層標準機（24/48ポート、PoEモデルあり）', verified: false,
          url: 'https://www.hpe.com/psnow/doc/a00059762enw.html' },
        { model: 'CX 6300 シリーズ', tier: 2, ports: 48, poe: true, note: 'スタック／高PoE要件のアクセス層', verified: false }
      ],
      aps: [
        { model: 'AP-500／600／700 シリーズ', note: 'Wi-Fi 6/6E/7対応の屋内AP', verified: false }
      ],
      wlc: { model: 'Mobility Controller（7000/9000シリーズ）／Central によるクラウド管理', note: 'クラウド管理構成では専用WLC筐体を置かない構成が一般的', verified: false },
      fw: [
        { model: '（他社次世代FWと組み合わせ）', tier: 1, note: 'Arubaゲートウェイの内蔵FW／IDPSで代替する構成も一般的', verified: false }
      ]
    }
  };

  /* ---------- クラウドカタログ ---------- */
  var CLOUDS = {
    aws: {
      key: 'aws', name: 'AWS', full: 'Amazon Web Services', color: '#FF9900',
      netUnit: 'VPC', hub: 'AWS Transit Gateway',
      privateConn: 'AWS Direct Connect', vpnConn: 'AWS Site-to-Site VPN',
      account: 'AWS Organizations（マルチアカウント）',
      iconUrl: 'https://aws.amazon.com/architecture/icons/',
      iconNote: '公式「AWS Architecture Icons」（四半期ごと更新）'
    },
    azure: {
      key: 'azure', name: 'Azure', full: 'Microsoft Azure', color: '#0078D4',
      netUnit: '仮想ネットワーク（VNet）', hub: 'Azure Virtual WAN／ハブ＆スポーク',
      privateConn: 'Azure ExpressRoute', vpnConn: 'Azure VPN Gateway',
      account: '管理グループ／サブスクリプション',
      iconUrl: 'https://learn.microsoft.com/ja-jp/azure/architecture/icons/',
      iconNote: '公式「Azure アーキテクチャ アイコン」（利用条件への同意後にZIP取得）'
    },
    gcp: {
      key: 'gcp', name: 'Google Cloud', full: 'Google Cloud Platform', color: '#4285F4',
      netUnit: 'VPC（共有VPC）', hub: 'Network Connectivity Center',
      privateConn: 'Cloud Interconnect（Dedicated／Partner）', vpnConn: 'Cloud VPN（HA VPN）',
      account: '組織／フォルダ／プロジェクト',
      iconUrl: 'https://cloud.google.com/icons',
      iconNote: '公式アイコン（SVG／PNG／作図ツール用ステンシル）'
    },
    oci: {
      key: 'oci', name: 'OCI', full: 'Oracle Cloud Infrastructure', color: '#C74634',
      netUnit: 'VCN（仮想クラウド・ネットワーク）', hub: 'DRG（動的ルーティング・ゲートウェイ）',
      privateConn: 'OCI FastConnect', vpnConn: 'OCI Site-to-Site VPN',
      account: 'テナンシ／コンパートメント',
      iconUrl: 'https://docs.oracle.com/en-us/iaas/Content/General/Reference/graphicsfordiagrams.htm',
      iconNote: '公式「OCI Architecture Diagram Toolkit」（EPS／PNG／SVG／Visioステンシル）'
    },
    fjcloud: {
      key: 'fjcloud', name: 'FJcloud-V', full: 'FJcloud-V（旧ニフクラ）', color: '#C7000B',
      netUnit: 'プライベートLAN', hub: '拠点間VPNゲートウェイ',
      privateConn: 'プライベートブリッジ／専用線接続（キャリア閉域）', vpnConn: '拠点間VPNゲートウェイ（IPsec）',
      account: 'リージョン／ゾーン',
      iconUrl: 'https://pfs.nifcloud.com/',
      iconNote: '公式「アイコン＆シンボル」（PNG＋SVG版／PowerPoint版）。2024-04-01にニフクラはFJcloud-Vへ名称変更',
      verifiedNote: 'プライベートLAN／拠点間VPNゲートウェイ／リモートアクセスVPNゲートウェイは公式ドキュメントで確認済み'
    }
  };

  /* ---------- 公式アイコン取得元 ---------- */
  var ICON_SOURCES = [
    { key: 'cisco', name: 'Cisco', kind: 'NW機器',
      url: 'https://www.cisco.com/c/en/us/about/brand-center/network-topology-icons.html',
      formats: 'EPS／JPG／Visio(VSS)／PowerPoint',
      license: '自由に利用可。ただし改変不可（you may use them freely, but you may not alter them）',
      auto: true },
    { key: 'yamaha', name: 'ヤマハ', kind: 'NW機器',
      url: 'https://network.yamaha.com/support/download/tool',
      formats: 'SVG／EPS／PNG',
      license: 'クリエイティブ・コモンズ 表示 - 改変禁止 4.0 国際（CC BY-ND 4.0）',
      auto: true },
    { key: 'aruba', name: 'HPE Aruba Networking', kind: 'NW機器',
      url: 'https://www.visiocafe.com/hpe.htm',
      formats: 'Visioステンシル（VSS／VSSX）',
      license: 'VisioCafe配布（HPE提供シェイプ）。利用条件は配布元の記載に従う',
      auto: false,
      note: 'SVG直接配布は確認できず。Visioで開いてSVG書き出しのうえ assets/icons/official に配置してください' },
    { key: 'aws', name: 'AWS', kind: 'クラウド',
      url: 'https://aws.amazon.com/architecture/icons/',
      formats: 'SVG／PNG／PowerPoint（四半期更新）',
      license: 'AWS Architecture Icons 利用条件に従う（改変・再配布に制限あり）',
      auto: true },
    { key: 'azure', name: 'Microsoft Azure', kind: 'クラウド',
      url: 'https://learn.microsoft.com/ja-jp/azure/architecture/icons/',
      formats: 'SVG（ZIP一括）',
      license: 'アーキテクチャ図・研修資料・文書での使用を許諾。切り抜き・反転・回転・変形は不可',
      auto: false,
      note: '利用条件への同意チェックを経てZIPを取得するため、手動ダウンロード後にZIPパスを指定してください' },
    { key: 'gcp', name: 'Google Cloud', kind: 'クラウド',
      url: 'https://cloud.google.com/icons',
      formats: 'SVG／PNG／作図ツール用ステンシル',
      license: 'Google Cloud のブランドガイドラインに従う',
      auto: false },
    { key: 'oci', name: 'Oracle Cloud', kind: 'クラウド',
      url: 'https://docs.oracle.com/en-us/iaas/Content/General/Reference/graphicsfordiagrams.htm',
      formats: 'EPS／PNG／SVG／Visioステンシル',
      license: 'Oracle 提供の利用条件に従う',
      auto: false },
    { key: 'fjcloud', name: 'FJcloud-V（旧ニフクラ）', kind: 'クラウド',
      url: 'https://pfs.nifcloud.com/',
      formats: 'PNG＋SVG／PowerPoint',
      license: '配布ページの利用条件に従う',
      auto: false }
  ];

  /* ---------- 拠点タイプ定義 ---------- */
  var SITE_TYPES = {
    hq: { label: '本社', icon: 'hq', layers3: true, dcFunc: true, order: 1 },
    branch_l: { label: '大規模拠点（支社）', icon: 'branch', layers3: true, dcFunc: false, order: 2 },
    branch_m: { label: '中規模拠点（支店）', icon: 'branch', layers3: false, dcFunc: false, order: 3 },
    branch_s: { label: '小規模拠点（営業所）', icon: 'shop', layers3: false, dcFunc: false, order: 4 },
    factory: { label: '工場・生産拠点', icon: 'factory', layers3: true, dcFunc: false, order: 5, ot: true },
    warehouse: { label: '倉庫・物流拠点', icon: 'warehouse', layers3: false, dcFunc: false, order: 6, ot: true },
    dc: { label: 'データセンター', icon: 'datacenter', layers3: true, dcFunc: true, order: 7 }
  };

  /* ---------- 業種プロファイル（帯域・端末係数の一般論） ---------- */
  var INDUSTRY = {
    office:      { label: 'オフィス中心',   bwPerUser: 1.0, devicePerUser: 1.15, apPerUser: 30 },
    engineering: { label: '設計・製造',     bwPerUser: 2.0, devicePerUser: 1.35, apPerUser: 30 },
    factory:     { label: '工場・現場',     bwPerUser: 0.8, devicePerUser: 1.50, apPerUser: 25 },
    retail:      { label: '店舗・多拠点',   bwPerUser: 0.6, devicePerUser: 1.30, apPerUser: 25 },
    rnd:         { label: '研究開発',       bwPerUser: 3.0, devicePerUser: 1.45, apPerUser: 25 }
  };

  var CLOUD_USAGE = {
    light:    { label: '低（オンプレ中心）',       bwFactor: 0.7 },
    standard: { label: '中（SaaS＋一部IaaS）',     bwFactor: 1.0 },
    heavy:    { label: '高（クラウドファースト）', bwFactor: 1.6 }
  };

  global.CATALOG = {
    VENDORS: VENDORS,
    CLOUDS: CLOUDS,
    ICON_SOURCES: ICON_SOURCES,
    SITE_TYPES: SITE_TYPES,
    INDUSTRY: INDUSTRY,
    CLOUD_USAGE: CLOUD_USAGE
  };
})(window);
