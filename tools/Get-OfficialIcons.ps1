<#
.SYNOPSIS
    ネットワーク構成図ビルダー用：各社公式アイコンの取得・変換スクリプト

.DESCRIPTION
    Cisco / ヤマハ / HPE Aruba Networking / AWS / Azure / Google Cloud /
    Oracle Cloud / FJcloud-V（旧ニフクラ）の公式アイコンを取得し、
    アプリが読み込める assets\icons\official-pack.js（データURI埋め込み）を生成します。

    ・自動取得できるもの      : Cisco / ヤマハ / AWS（公開ZIPへ直接アクセス可能）
    ・手動ダウンロードが必要  : Azure（利用条件への同意）/ Google Cloud / Oracle / FJcloud-V
                                → ダウンロード済みZIPを -ManualZipDir に置いて実行

    各社アイコンは「改変不可」を条件とする配布が一般的です。本スクリプトは
    ファイルの内容を改変せず、そのままデータURIとして埋め込みます（拡大縮小のみ）。
    生成物 official-pack.js は社外配布せず、取得者の環境内で利用してください。

.PARAMETER Vendors
    取得対象。cisco / yamaha / aws / all（既定 = 自動取得可能な3社）

.PARAMETER ManualZipDir
    手動ダウンロードしたZIP（azure*.zip, google*.zip, oci*.zip, nifcloud*.zip など）を置いたフォルダ

.PARAMETER ListOnly
    取得元一覧とライセンスの表示のみ行い、ダウンロードしない

.PARAMETER BuildOnly
    ダウンロードを行わず、既に assets\icons\official 配下にあるファイルから
    official-pack.js を再生成する

.EXAMPLE
    .\Get-OfficialIcons.ps1 -ListOnly

.EXAMPLE
    .\Get-OfficialIcons.ps1 -Vendors cisco,yamaha,aws

.EXAMPLE
    .\Get-OfficialIcons.ps1 -ManualZipDir "$env:USERPROFILE\Downloads" -BuildOnly:$false

.NOTES
    Windows PowerShell 5.1 / PowerShell 7 対応
#>
[CmdletBinding()]
param(
    [string[]]$Vendors = @('cisco', 'yamaha', 'aws'),
    [string]$ManualZipDir = '',
    [switch]$ListOnly,
    [switch]$BuildOnly
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$Root      = Split-Path -Parent $PSScriptRoot
$IconRoot  = Join-Path $Root 'assets\icons\official'
$PackPath  = Join-Path $Root 'assets\icons\official-pack.js'
$WorkDir   = Join-Path $env:TEMP 'ndb-icons'

function Write-Head($t) { Write-Host ''; Write-Host ('== ' + $t + ' ') -ForegroundColor Cyan -NoNewline; Write-Host ('=' * [Math]::Max(0, 60 - $t.Length)) -ForegroundColor DarkCyan }
function Write-Ok  ($t) { Write-Host ('  [OK]   ' + $t) -ForegroundColor Green }
function Write-Skip($t) { Write-Host ('  [SKIP] ' + $t) -ForegroundColor DarkYellow }
function Write-Err2($t) { Write-Host ('  [NG]   ' + $t) -ForegroundColor Red }

# ---------------------------------------------------------------------------
# 取得元定義
# ---------------------------------------------------------------------------
$Sources = @(
    [pscustomobject]@{ Key = 'cisco';   Name = 'Cisco';                    Kind = 'NW機器';   Auto = $true;
        Page = 'https://www.cisco.com/c/en/us/about/brand-center/network-topology-icons.html'
        License = '自由に利用可・改変不可 (you may use them freely, but you may not alter them)' }
    [pscustomobject]@{ Key = 'yamaha';  Name = 'ヤマハ';                   Kind = 'NW機器';   Auto = $true;
        Page = 'https://network.yamaha.com/support/download/tool'
        License = 'CC BY-ND 4.0（表示・改変禁止）※出典表記が必要' }
    [pscustomobject]@{ Key = 'aruba';   Name = 'HPE Aruba Networking';     Kind = 'NW機器';   Auto = $false;
        Page = 'https://www.visiocafe.com/hpe.htm'
        License = 'VisioCafe配布のHPEシェイプ。Visioで開きSVG書き出しのうえ手動配置' }
    [pscustomobject]@{ Key = 'aws';     Name = 'AWS';                      Kind = 'クラウド'; Auto = $true;
        Page = 'https://aws.amazon.com/architecture/icons/'
        License = 'AWS Architecture Icons 利用条件に従う（四半期ごと更新）' }
    [pscustomobject]@{ Key = 'azure';   Name = 'Microsoft Azure';          Kind = 'クラウド'; Auto = $false;
        Page = 'https://learn.microsoft.com/ja-jp/azure/architecture/icons/'
        License = 'アーキテクチャ図・研修資料・文書での使用を許諾。切り抜き／反転／回転／変形は不可' }
    [pscustomobject]@{ Key = 'gcp';     Name = 'Google Cloud';             Kind = 'クラウド'; Auto = $false;
        Page = 'https://cloud.google.com/icons'
        License = 'Google Cloud ブランドガイドラインに従う' }
    [pscustomobject]@{ Key = 'oci';     Name = 'Oracle Cloud';             Kind = 'クラウド'; Auto = $false;
        Page = 'https://docs.oracle.com/en-us/iaas/Content/General/Reference/graphicsfordiagrams.htm'
        License = 'Oracle 提供の利用条件に従う' }
    [pscustomobject]@{ Key = 'fjcloud'; Name = 'FJcloud-V（旧ニフクラ）';  Kind = 'クラウド'; Auto = $false;
        Page = 'https://pfs.nifcloud.com/'
        License = '配布ページの利用条件に従う' }
)

# ---------------------------------------------------------------------------
# アイコンIDへのマッピング（ファイル名の正規表現。先に一致したものを採用）
#   キー書式: "<vendor>:<iconId>"  （クラウドは "<iconId>" のみでも可）
# ---------------------------------------------------------------------------
$MapRules = @{
    cisco = @(
        @{ Id = 'router';         Rx = '(?i)^router(_|\.|-)' }
        @{ Id = 'router-sdwan';   Rx = '(?i)(sd[-_ ]?wan|vedge|viptela)' }
        @{ Id = 'router-center';  Rx = '(?i)(router.*with.*firewall|core.*router|edge.*router)' }
        @{ Id = 'firewall';       Rx = '(?i)^firewall' }
        @{ Id = 'utm';            Rx = '(?i)(asa|adaptive.*security|firepower|secure.*firewall)' }
        @{ Id = 'switch-core';    Rx = '(?i)(multilayer|layer.?3.*switch|core.*switch)' }
        @{ Id = 'switch-dist';    Rx = '(?i)(workgroup.*switch|layer.?2.*switch)' }
        @{ Id = 'switch-access';  Rx = '(?i)(workgroup.*switch|^switch)' }
        @{ Id = 'switch-poe';     Rx = '(?i)(poe|power.*over.*ethernet)' }
        @{ Id = 'ap';             Rx = '(?i)(access.*point|wireless.*ap|^ap_)' }
        @{ Id = 'wlc';            Rx = '(?i)(wireless.*(lan)?.*controller|wlc)' }
        @{ Id = 'loadbalancer';   Rx = '(?i)(load.*balanc|content.*switch)' }
        @{ Id = 'server';         Rx = '(?i)(^server|standard.*host|file.*server)' }
        @{ Id = 'storage';        Rx = '(?i)(storage|disk.*subsystem|nas)' }
        @{ Id = 'pc';             Rx = '(?i)(^pc\b|workstation|desktop)' }
        @{ Id = 'phone';          Rx = '(?i)(ip.*phone|^phone)' }
        @{ Id = 'internet';       Rx = '(?i)(^cloud|internet)' }
    )
    yamaha = @(
        @{ Id = 'router';         Rx = '(?i)rtx8(3|1)0|rtx1[02]' }
        @{ Id = 'router-center';  Rx = '(?i)rtx(35|30|50)' }
        @{ Id = 'router-sdwan';   Rx = '(?i)rtx13' }
        @{ Id = 'firewall';       Rx = '(?i)fwx' }
        @{ Id = 'utm';            Rx = '(?i)utx' }
        @{ Id = 'switch-core';    Rx = '(?i)swx3[12]' }
        @{ Id = 'switch-dist';    Rx = '(?i)swx31' }
        @{ Id = 'switch-access';  Rx = '(?i)swx2[123]' }
        @{ Id = 'switch-poe';     Rx = '(?i)swx2.*p' }
        @{ Id = 'ap';             Rx = '(?i)wlx' }
        @{ Id = 'pc';             Rx = '(?i)(pc|computer|note)' }
        @{ Id = 'phone';          Rx = '(?i)(phone|denwa|tel)' }
        @{ Id = 'internet';       Rx = '(?i)(internet|cloud)' }
        @{ Id = 'hq';             Rx = '(?i)(honsha|building|biru)' }
        @{ Id = 'branch';         Rx = '(?i)(shiten|branch)' }
    )
    aruba = @(
        @{ Id = 'router';         Rx = '(?i)(gateway.*900|7005|7010|9004)' }
        @{ Id = 'router-center';  Rx = '(?i)(gateway.*72|9012|edgeconnect)' }
        @{ Id = 'switch-core';    Rx = '(?i)(83[26]5|8360|6400|cx.*84)' }
        @{ Id = 'switch-dist';    Rx = '(?i)63\d\d' }
        @{ Id = 'switch-access';  Rx = '(?i)6[12]\d\d' }
        @{ Id = 'ap';             Rx = '(?i)(^ap[-_]?\d|access.*point)' }
        @{ Id = 'wlc';            Rx = '(?i)(mobility.*controller|mm|7[02]\d\d)' }
    )
    cloud = @(
        @{ Id = 'cloud-aws';      Rx = '(?i)(aws[-_ ]?cloud|^arch[-_]?aws|amazon.*web.*services)' }
        @{ Id = 'cloud-azure';    Rx = '(?i)(^\d+[-_]icon[-_]service[-_]Azure$|azure.*logo|microsoft.*azure)' }
        @{ Id = 'cloud-gcp';      Rx = '(?i)(google[-_ ]?cloud|^gcp)' }
        @{ Id = 'cloud-oci';      Rx = '(?i)(oracle.*cloud|^oci)' }
        @{ Id = 'cloud-fjcloud';  Rx = '(?i)(fjcloud|nifcloud|nifty)' }
        @{ Id = 'vpn-gw';         Rx = '(?i)(vpn.*gateway|site.*to.*site.*vpn)' }
        @{ Id = 'private-link';   Rx = '(?i)(direct.*connect|expressroute|interconnect|fastconnect|private.*bridge)' }
        @{ Id = 'database';       Rx = '(?i)(^.*(rds|sql.*database|cloud.*sql|autonomous.*database).*$)' }
        @{ Id = 'vm-host';        Rx = '(?i)(ec2|virtual.*machine|compute.*engine|^.*instance.*$)' }
        @{ Id = 'storage';        Rx = '(?i)(simple.*storage|s3|blob.*storage|cloud.*storage|object.*storage)' }
        @{ Id = 'loadbalancer';   Rx = '(?i)(load.*balanc)' }
    )
}

# ---------------------------------------------------------------------------
# 一覧表示
# ---------------------------------------------------------------------------
function Show-Sources {
    Write-Head '公式アイコン 取得元一覧'
    $Sources | Select-Object `
        @{n = '提供元'; e = { $_.Name } },
        @{n = '区分'; e = { $_.Kind } },
        @{n = '自動取得'; e = { if ($_.Auto) { '可' } else { '手動' } } },
        @{n = 'ライセンス・利用条件'; e = { $_.License } } |
        Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
    Write-Host '  URL:' -ForegroundColor DarkGray
    foreach ($s in $Sources) { Write-Host ('    {0,-24} {1}' -f $s.Name, $s.Page) -ForegroundColor DarkGray }
    Write-Host ''
    Write-Host '  ※ 手動取得分は、ダウンロードしたZIPを -ManualZipDir に指定したフォルダへ置いて再実行してください。' -ForegroundColor DarkGray
}

# ---------------------------------------------------------------------------
# ダウンロード補助
# ---------------------------------------------------------------------------
function Get-File([string]$Url, [string]$Dest) {
    New-Item -ItemType Directory -Force -Path (Split-Path $Dest) | Out-Null
    Invoke-WebRequest -Uri $Url -OutFile $Dest -UseBasicParsing -TimeoutSec 300
}
function Expand-To([string]$Zip, [string]$Dest) {
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    Expand-Archive -LiteralPath $Zip -DestinationPath $Dest -Force
}
function Get-ZipLinks([string]$PageUrl, [string]$Filter) {
    $res = Invoke-WebRequest -Uri $PageUrl -UseBasicParsing -TimeoutSec 120
    $base = [Uri]$PageUrl
    $links = @()
    foreach ($m in [regex]::Matches($res.Content, '(?i)href\s*=\s*["'']([^"'']+\.zip)["'']')) {
        $u = $m.Groups[1].Value
        try { $abs = (New-Object Uri($base, $u)).AbsoluteUri } catch { continue }
        if (-not $Filter -or $abs -match $Filter) { $links += $abs }
    }
    $links | Select-Object -Unique
}

# ---------------------------------------------------------------------------
# ベンダー別取得
# ---------------------------------------------------------------------------
function Fetch-Cisco {
    Write-Head 'Cisco ネットワークトポロジーアイコン'
    $dest = Join-Path $IconRoot 'cisco'
    # 公開されている固定URL（brand-center 掲載のパッケージ）
    $urls = @(
        'https://www.cisco.com/c/dam/en_us/about/ac50/ac47/3015_jpeg.zip',
        'https://www.cisco.com/c/dam/en_us/about/ac50/ac47/doc_jpg.zip'
    )
    $got = $false
    foreach ($u in $urls) {
        $zip = Join-Path $WorkDir ('cisco_' + [IO.Path]::GetFileName($u))
        try {
            Get-File $u $zip
            Expand-To $zip $dest
            Write-Ok ('取得: ' + [IO.Path]::GetFileName($u))
            $got = $true
        } catch { Write-Skip ('取得できず: ' + $u + ' (' + $_.Exception.Message + ')') }
    }
    if (-not $got) {
        Write-Err2 '自動取得に失敗しました。ブラウザで次のページから ZIP を取得し -ManualZipDir へ配置してください。'
        Write-Host  '        https://www.cisco.com/c/en/us/about/brand-center/network-topology-icons.html'
    }
}

function Fetch-Yamaha {
    Write-Head 'ヤマハ ネットワーク製品 アイコン'
    $dest = Join-Path $IconRoot 'yamaha'
    try {
        $links = Get-ZipLinks 'https://network.yamaha.com/support/download/tool' 'svg|icon|zip'
        if (-not $links) { throw 'ページ内にZIPリンクが見つかりません' }
        $n = 0
        foreach ($u in $links) {
            $zip = Join-Path $WorkDir ('yamaha_' + [IO.Path]::GetFileName($u))
            try { Get-File $u $zip; Expand-To $zip $dest; $n++ } catch { }
        }
        if ($n -gt 0) { Write-Ok ("$n 個のZIPを展開しました") } else { throw '展開に失敗' }
        # CC BY-ND 4.0 の出典表記を残す
        $att = Join-Path $IconRoot 'ATTRIBUTIONS.txt'
        Add-Content -Path $att -Encoding UTF8 -Value 'ヤマハ株式会社「ヤマハネットワーク製品 アイコン」 https://network.yamaha.com/support/download/tool （CC BY-ND 4.0 / 改変せず使用）'
    } catch {
        Write-Err2 ('自動取得に失敗しました: ' + $_.Exception.Message)
        Write-Host  '        https://network.yamaha.com/support/download/tool から SVG/PNG を取得し -ManualZipDir へ配置してください。'
    }
}

function Fetch-Aws {
    Write-Head 'AWS Architecture Icons'
    $dest = Join-Path $IconRoot 'aws'
    try {
        $links = Get-ZipLinks 'https://aws.amazon.com/architecture/icons/' 'Asset[-_]?Package|Architecture[-_]?Icons'
        if (-not $links) { throw 'ページ内にアセットパッケージのZIPリンクが見つかりません' }
        $u = $links[0]
        $zip = Join-Path $WorkDir 'aws_assets.zip'
        Get-File $u $zip
        Expand-To $zip $dest
        Write-Ok ('取得: ' + [IO.Path]::GetFileName($u))
    } catch {
        Write-Err2 ('自動取得に失敗しました: ' + $_.Exception.Message)
        Write-Host  '        https://aws.amazon.com/architecture/icons/ からアセットパッケージZIPを取得し -ManualZipDir へ配置してください。'
    }
}

function Expand-ManualZips {
    if (-not $ManualZipDir) { return }
    if (-not (Test-Path $ManualZipDir)) { Write-Skip ('ManualZipDir が見つかりません: ' + $ManualZipDir); return }
    Write-Head '手動ダウンロードZIPの展開'
    $rules = @(
        @{ Rx = '(?i)azure'; Dir = 'azure' }
        @{ Rx = '(?i)(google|gcp)'; Dir = 'gcp' }
        @{ Rx = '(?i)(oracle|oci)'; Dir = 'oci' }
        @{ Rx = '(?i)(nifcloud|nifty|fjcloud)'; Dir = 'fjcloud' }
        @{ Rx = '(?i)(aruba|hpe)'; Dir = 'aruba' }
        @{ Rx = '(?i)(cisco)'; Dir = 'cisco' }
        @{ Rx = '(?i)(yamaha|rtx|swx|wlx)'; Dir = 'yamaha' }
        @{ Rx = '(?i)(aws|amazon)'; Dir = 'aws' }
    )
    foreach ($zipFile in (Get-ChildItem -Path $ManualZipDir -Filter *.zip -File)) {
        $hit = $null
        foreach ($r in $rules) { if ($zipFile.Name -match $r.Rx) { $hit = $r; break } }
        if ($hit) {
            try {
                Expand-To $zipFile.FullName (Join-Path $IconRoot $hit.Dir)
                Write-Ok ($zipFile.Name + ' -> ' + $hit.Dir)
            } catch { Write-Err2 ($zipFile.Name + ' の展開に失敗: ' + $_.Exception.Message) }
        } else {
            Write-Skip ($zipFile.Name + '（対象ベンダーを判別できず）')
        }
    }
}

# ---------------------------------------------------------------------------
# official-pack.js の生成
# ---------------------------------------------------------------------------
function Get-MimeType([string]$ext) {
    switch ($ext.ToLower()) {
        '.svg' { 'image/svg+xml' }
        '.png' { 'image/png' }
        '.jpg' { 'image/jpeg' }
        '.jpeg' { 'image/jpeg' }
        '.gif' { 'image/gif' }
        default { $null }
    }
}

function Build-Pack {
    Write-Head 'official-pack.js の生成'
    if (-not (Test-Path $IconRoot)) {
        Write-Err2 ('アイコンフォルダがありません: ' + $IconRoot)
        return
    }
    $files = Get-ChildItem -Path $IconRoot -Recurse -File |
             Where-Object { Get-MimeType $_.Extension }
    Write-Host ('  対象ファイル: {0} 件' -f $files.Count)

    # 上書きマップ（任意）: tools\icon-map.json に { "yamaha:router": "相対パス" } 形式で指定可能
    $override = @{}
    $ovPath = Join-Path $PSScriptRoot 'icon-map.json'
    if (Test-Path $ovPath) {
        (Get-Content $ovPath -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties |
            ForEach-Object { $override[$_.Name] = $_.Value }
        Write-Ok ('上書きマップを読み込みました: ' + $override.Count + ' 件')
    }

    $picked = [ordered]@{}
    function Try-Pick([string]$key, [System.IO.FileInfo[]]$pool, [string]$rx) {
        if ($picked.Contains($key)) { return }
        # SVG を最優先、次に PNG、最後に JPG
        foreach ($ext in @('.svg', '.png', '.jpg', '.jpeg')) {
            $hit = $pool | Where-Object { $_.Extension -ieq $ext -and $_.BaseName -match $rx } |
                   Sort-Object { $_.BaseName.Length } | Select-Object -First 1
            if ($hit) { $picked[$key] = $hit; return }
        }
    }

    foreach ($vendorKey in @('cisco', 'yamaha', 'aruba')) {
        $pool = $files | Where-Object { $_.FullName -like ('*\' + $vendorKey + '\*') }
        if (-not $pool) { continue }
        foreach ($rule in $MapRules[$vendorKey]) {
            Try-Pick ($vendorKey + ':' + $rule.Id) $pool $rule.Rx
        }
    }
    $cloudPool = $files | Where-Object { $_.FullName -match '\\(aws|azure|gcp|oci|fjcloud)\\' }
    foreach ($rule in $MapRules['cloud']) { Try-Pick $rule.Id $cloudPool $rule.Rx }

    # 上書きマップを適用
    foreach ($k in $override.Keys) {
        $p = Join-Path $IconRoot $override[$k]
        if (Test-Path $p) { $picked[$k] = Get-Item $p } else { Write-Skip ('上書き先が見つかりません: ' + $override[$k]) }
    }

    if ($picked.Count -eq 0) {
        Write-Err2 'マッピングできたアイコンが 0 件でした。official-pack.js は生成しません。'
        Write-Host '        assets\icons\official 配下のファイル名を確認し、tools\icon-map.json で明示指定してください。'
        return
    }

    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('/* 自動生成ファイル: tools\Get-OfficialIcons.ps1 が生成 — 手動編集しないでください */')
    [void]$sb.AppendLine('/* 各社公式アイコンをデータURIとして格納しています。社外配布はしないでください。 */')
    [void]$sb.AppendLine('window.OFFICIAL_ICON_PACK = {')
    [void]$sb.AppendLine('  meta: {')
    [void]$sb.AppendLine(('    generated: "' + (Get-Date -Format 'yyyy-MM-dd HH:mm') + '",'))
    [void]$sb.AppendLine('    sources: [')
    foreach ($s in $Sources) {
        [void]$sb.AppendLine(('      { name: "' + $s.Name + '", url: "' + $s.Page + '", license: "' + ($s.License -replace '"', "'") + '" },'))
    }
    [void]$sb.AppendLine('    ]')
    [void]$sb.AppendLine('  },')
    [void]$sb.AppendLine('  icons: {')

    $n = 0
    foreach ($k in $picked.Keys) {
        $f = $picked[$k]
        $mime = Get-MimeType $f.Extension
        $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
        [void]$sb.AppendLine(('    "' + $k + '": "data:' + $mime + ';base64,' + $b64 + '",'))
        $n++
        Write-Host ('    {0,-24} <- {1}' -f $k, $f.Name) -ForegroundColor DarkGray
    }
    [void]$sb.AppendLine('  }')
    [void]$sb.AppendLine('};')

    New-Item -ItemType Directory -Force -Path (Split-Path $PackPath) | Out-Null
    [IO.File]::WriteAllText($PackPath, $sb.ToString(), (New-Object Text.UTF8Encoding($false)))
    $kb = [Math]::Round((Get-Item $PackPath).Length / 1KB)
    Write-Ok ("official-pack.js を生成しました（$n 点 / $kb KB）")
    Write-Host ('        ' + $PackPath) -ForegroundColor DarkGray

    # 未マッピングのIDを報告
    $wantAll = @()
    foreach ($vk in @('cisco', 'yamaha', 'aruba')) { foreach ($r in $MapRules[$vk]) { $wantAll += ($vk + ':' + $r.Id) } }
    foreach ($r in $MapRules['cloud']) { $wantAll += $r.Id }
    $missing = $wantAll | Where-Object { -not $picked.Contains($_) }
    if ($missing) {
        Write-Host ''
        Write-Host ('  未マッピング（内蔵アイコンで描画されます）: {0} 件' -f $missing.Count) -ForegroundColor DarkYellow
        Write-Host ('    ' + ($missing -join ', ')) -ForegroundColor DarkGray
    }
}

# ---------------------------------------------------------------------------
# メイン
# ---------------------------------------------------------------------------
Write-Host ''
Write-Host ' ネットワーク構成図ビルダー / 公式アイコン取得ツール' -ForegroundColor White
Write-Host ' -----------------------------------------------------' -ForegroundColor DarkGray

Show-Sources
if ($ListOnly) { return }

New-Item -ItemType Directory -Force -Path $WorkDir  | Out-Null
New-Item -ItemType Directory -Force -Path $IconRoot | Out-Null

if (-not $BuildOnly) {
    $v = if ($Vendors -contains 'all') { @('cisco', 'yamaha', 'aws') } else { $Vendors }
    if ($v -contains 'cisco')  { Fetch-Cisco }
    if ($v -contains 'yamaha') { Fetch-Yamaha }
    if ($v -contains 'aws')    { Fetch-Aws }
    Expand-ManualZips
}

Build-Pack

Write-Host ''
Write-Host ' 完了しました。index.html を開き直し、[5. アイコン] で「公式アイコン」を選択してください。' -ForegroundColor White
Write-Host ''
