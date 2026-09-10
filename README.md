# ネットワーク構成図ビルダー

設定要件（企業規模・拠点構成・物理ネットワーク・マルチクラウド）を入力すると、
一般論に基づく構成を自動でサイジングし、SVGの構成図・機器一覧・設計方針を生成するローカルWebアプリです。

- 依存パッケージなし。`start.cmd`（または `index.html`）をダブルクリックで起動します。
- サーバ不要・オフライン動作。入力内容は外部へ送信しません。

## 出力

| タブ | 内容 |
|---|---|
| 広域ネットワーク構成図 | クラウド／接続基盤／WAN網／拠点群を1枚に配置。拠点はタイプ別に集約表示 |
| 拠点物理構成図 | 選択拠点のWAN〜エッジ〜コア〜ディストリ〜アクセス〜接続デバイスを階層表示 |
| マルチクラウド構成図 | オンプレ／接続方式（専用線・VPN）／各クラウドのランディングゾーン |
| 機器一覧（BOM） | 全社サマリ・機器一覧・拠点別サイジング・クラウド構成 |
| 設計方針・根拠 | 採用した積算式と係数、選定理由、公式アイコンの取得元とライセンス |

エクスポートは **SVG / PNG / CSV（UTF-8 BOM付き）/ 印刷 / 要件JSON** に対応しています。

## 入力できる設定要件

1. **企業規模** — 総利用者数、業種プロファイル、クラウド利用度
2. **拠点構成** — 利用者数からの自動生成、拠点ごとの種別・人数の手動編集
3. **物理ネットワーク／接続デバイス** — 主要ベンダー（Cisco / YAMAHA / HPE Aruba Networking）、
   WAN方式（閉域網 / インターネットVPN / SD-WAN）、冗長化レベル、ローカルブレイクアウト、
   無線LAN（密度・管理方式）、IP電話、802.1X、UTM、SASE
4. **マルチクラウド** — AWS / Azure / Google Cloud / Oracle Cloud / FJcloud-V（旧ニフクラ）の
   採否・位置づけ（主系／副系／DR）・接続方式（インターネット／専用線）、クラウド間相互接続、オンプレDCの維持
5. **アイコン** — 内蔵（ベンダー中立）／公式アイコン

## 公式アイコンについて

各社の公式アイコンは「改変不可」を条件とする配布が一般的なため、**本アプリには同梱していません**。
内蔵アイコンは本アプリ用に描き起こしたベンダー中立形状で、各社の意匠を模したものではありません。

公式アイコンを使う場合は、次のスクリプトで取得・変換してください。

```powershell
# 取得元とライセンスの一覧だけ確認する
powershell -ExecutionPolicy Bypass -File .\tools\Get-OfficialIcons.ps1 -ListOnly

# 自動取得できるもの（Cisco / ヤマハ / AWS）を取得して official-pack.js を生成
powershell -ExecutionPolicy Bypass -File .\tools\Get-OfficialIcons.ps1

# Azure / Google Cloud / Oracle / FJcloud-V は手動ダウンロードしたZIPを渡す
powershell -ExecutionPolicy Bypass -File .\tools\Get-OfficialIcons.ps1 -ManualZipDir "$env:USERPROFILE\Downloads"
```

生成された `assets\icons\official-pack.js` を読み込むと、画面の「5. アイコン」で
**公式アイコン** が選択できるようになります（未取得時は選択不可）。
ファイル名の自動マッピングが外れる場合は `tools\icon-map.json` で明示指定できます
（`tools\icon-map.sample.json` を複製して編集してください）。

```json
{
  "yamaha:router": "yamaha/rtx830.svg",
  "cloud-aws": "aws/Architecture-Group-Icons/AWS-Cloud_32.svg"
}
```

### 取得元とライセンス

| 提供元 | 区分 | URL | 条件 |
|---|---|---|---|
| Cisco | NW機器 | https://www.cisco.com/c/en/us/about/brand-center/network-topology-icons.html | 自由に利用可・**改変不可** |
| ヤマハ | NW機器 | https://network.yamaha.com/support/download/tool | **CC BY-ND 4.0**（表示・改変禁止／出典表記が必要） |
| HPE Aruba Networking | NW機器 | https://www.visiocafe.com/hpe.htm | Visioステンシル配布。SVG化して手動配置 |
| AWS | クラウド | https://aws.amazon.com/architecture/icons/ | AWS Architecture Icons 利用条件 |
| Microsoft Azure | クラウド | https://learn.microsoft.com/ja-jp/azure/architecture/icons/ | 図・研修資料・文書での使用を許諾。切り抜き／反転／回転／変形は不可 |
| Google Cloud | クラウド | https://cloud.google.com/icons | Google Cloud ブランドガイドライン |
| Oracle Cloud | クラウド | https://docs.oracle.com/en-us/iaas/Content/General/Reference/graphicsfordiagrams.htm | Oracle 提供の利用条件 |
| FJcloud-V（旧ニフクラ） | クラウド | https://pfs.nifcloud.com/ | 配布ページの利用条件 |

生成した `official-pack.js` は各社アイコンの実データを含みます。**社外への再配布は行わないでください。**

## サイジングの考え方

すべての係数は `js/sizing.js` の `K` に集約しており、画面の「設計方針・根拠」タブに算出式として表示されます。

| 項目 | 既定値 |
|---|---|
| ポート予備率 | 20% |
| アップリンク控除 | 4ポート／台 |
| 無線併用時の有線接続率 | 0.65 |
| 複合機 | 1台 / 50名 |
| カメラ・入退室 | 1台 / 40名 |
| 無線AP | 1台 / 25〜30名（業種別）、高密度時 ×1.5 |
| 1人あたりWAN帯域 | 0.6〜3.0 Mbps（業種別）× クラウド利用度係数 0.7／1.0／1.6 |
| センタ集線係数 | 0.6 |
| ルータ性能余裕 | 1.5倍（VPN方式ではIPsecスループットで判定） |
| 同時NATセッション | 150／人（公表値のある機種は本値でも判定） |
| IP電話の専用ポート | 台数 × 0.2（残りはPCとデイジーチェーン） |
| 3層構成の閾値 | 拠点300名以上 |

## 機器カタログの扱い

`js/catalog.js` の各機種には `verified` フラグを持たせています。

- `verified: true` … ベンダー公式ページで数値・位置づけを確認済み（`url` に出典）
- `verified: false` … 製品の位置づけのみ公式準拠。**型番・ポート数・性能値は最新カタログでの確認が必要**

BOMタブでも「公式確認済」「要確認」として区別表示されます。

## ファイル構成

```
network-diagram-builder\
  index.html                    画面
  start.cmd                     起動
  css\app.css
  js\icons.js                   内蔵アイコン＋公式パック解決
  js\catalog.js                 機器／クラウド／アイコン取得元カタログ
  js\sizing.js                  サイジングエンジン
  js\diagram.js                 SVGレンダラ（3ビュー）
  js\app.js                     UI制御・エクスポート
  tools\Get-OfficialIcons.ps1   公式アイコン取得・変換
  tools\icon-map.sample.json    アイコン明示マッピングの記入例（icon-map.json にリネームして使用）
  assets\icons\official\        取得した公式アイコンの展開先
  assets\icons\official-pack.js 生成物（未取得時は存在しない）
```

## 制約

- 出力は一般論に基づく概算です。実案件では既存設備・棟内配線・回線契約・OT要件・
  セキュリティポリシーの実測に基づく見直しが必要です。
- AP台数は人数ベースの概算です。床面積・什器レイアウト・電波シミュレーションによる確定は行いません。
- クラウドのCIDR設計、アカウント／サブスクリプション分割、共有サービス配置は出力範囲外です。
