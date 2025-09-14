# idea - JPO Patent Database & Search System

JPO（日本特許庁）の特許情報標準データを用いたローカル特許データベースと検索UIシステム

## 概要

ideaは、特許庁が提供する「特許情報標準データ（TSV形式）」を取り込み、ローカル環境で高速な特許検索を可能にするシステムです。

### 特徴

- 📊 **標準データ対応**: JPO特許情報標準データ（2025/03/24仕様）に準拠
- 🔍 **日本語全文検索**: PGroongaによる高速な日本語検索
- 🎯 **多様な検索条件**: IPC/FI/Fターム分類、出願人、日付範囲での絞り込み
- 🤖 **Mastraエージェント**: ETL処理とレポート生成の自動化
- 🚀 **簡単セットアップ**: Docker Composeで2コマンド起動

## クイックスタート

### 前提条件

- Node.js 18以上
- pnpm 8以上
- Docker & Docker Compose
- 特許庁「特許情報の一括ダウンロードサービス」への登録（データ取得用）

### セットアップ

```bash
# 1. 環境変数の設定
cp .env.example .env

# 2. Docker起動（PostgreSQL + PGroonga + pgvector）
docker compose -f docker/compose/docker-compose.yml up -d

# 3. 依存関係インストールとDB初期化
pnpm bootstrap
pnpm prisma:migrate

# 4. サンプルデータのインポート
pnpm import:sample

# 5. インデックス構築
pnpm index:rebuild

# 6. 起動
pnpm dev
```

アクセス先:
- Web UI: http://localhost:5173
- API: http://localhost:3000
- API Health: http://localhost:3000/health

## プロジェクト構成

```
idea/
├── apps/
│   ├── web/         # Vite + React + Chakra UI（検索UI）
│   └── agent/       # Mastraエージェント（ETL/検索/レポート）
├── services/
│   └── api/         # Express + Prisma（REST API）
├── packages/
│   ├── db/          # Prismaスキーマ & クライアント
│   └── parsers/     # TSVパーサー & マッピング
├── docker/
│   └── compose/     # Docker Compose設定
├── scripts/         # インポート/インデックス再構築スクリプト
├── data/            # TSVデータ配置場所
└── docs/
    └── mapping.yml  # TSVカラム→DBフィールドマッピング
```

## データ取得と取り込み

### 1. データ取得

特許庁の「特許情報の一括ダウンロードサービス」から標準データ（TSV形式）をダウンロード:
https://www.jpo.go.jp/system/laws/sesaku/data/download.html

**注意**: サービス利用には事前登録が必要です。

### 2. データ配置

ダウンロードしたZIPファイルを解凍し、TSVファイルを `data/` ディレクトリに配置:

```bash
data/
├── applications_YYYYMMDD.tsv  # 出願データ
├── parties_YYYYMMDD.tsv       # 出願人データ
├── ipcs_YYYYMMDD.tsv          # IPC分類
├── fis_YYYYMMDD.tsv           # FI分類
├── fterms_YYYYMMDD.tsv        # Fターム
├── citations_YYYYMMDD.tsv     # 引用文献
└── legal_events_YYYYMMDD.tsv  # 経過情報
```

### 3. データインポート

Mastraエージェントを使用:

```bash
# 個別インポート
cd apps/agent
tsx src/index.ts import ../../data/applications_20240101.tsv application
tsx src/index.ts import ../../data/parties_20240101.tsv party
tsx src/index.ts import ../../data/ipcs_20240101.tsv ipc

# インデックス再構築
tsx src/index.ts index all
```

## API エンドポイント

### 検索
```
GET /api/search
  ?q=キーワード
  &applicant=出願人名
  &ipc=IPC分類
  &yearFrom=2020
  &yearTo=2024
  &page=1
  &limit=50
```

### 詳細取得
```
GET /api/applications/:id
```

### 統計情報
```
GET /api/stats
```

### サジェスト
```
GET /api/suggest?type=applicant&q=トヨタ
```

## Mastra エージェント

### 利用可能なツール

1. **tsv-import**: TSVデータのインポート
2. **build-index**: 検索インデックスの構築
3. **search-patents**: 特許検索
4. **generate-report**: レポート生成

### 使用例

```bash
cd apps/agent

# 検索実行
tsx src/index.ts search "生分解性プラスチック"

# レポート生成
tsx src/index.ts report <app_id_1> <app_id_2> ...
```

## 開発

### ローカル開発

```bash
# APIのみ起動
cd services/api && pnpm dev

# Webのみ起動
cd apps/web && pnpm dev

# Agentのみ起動
cd apps/agent && pnpm dev
```

### Prismaスキーマ変更時

```bash
# マイグレーション作成
pnpm prisma:migrate

# Prisma Client再生成
pnpm prisma:generate

# Prisma Studio起動
pnpm prisma:studio
```

## ライセンス

### ソフトウェア
MIT License - 詳細は [LICENSE](LICENSE) を参照

### データ利用
特許情報標準データの利用には、特許庁の利用規約が適用されます。
詳細は [docs/LICENSE-DATA.txt](docs/LICENSE-DATA.txt) を参照してください。

## 注意事項

1. **J-PlatPat スクレイピング禁止**: J-PlatPatへの自動アクセス・スクレイピングは禁止されています
2. **データ取得**: 必ず特許庁の公式サービスを通じてデータを取得してください
3. **機密情報**: 発明の詳細情報を扱う場合は適切なセキュリティ対策を実施してください

## 貢献

Issue や Pull Request を歓迎します。

## サポート

問題が発生した場合は、GitHubのIssueに報告してください。

## 参考リンク

- [特許庁 - 特許情報の一括ダウンロードサービス](https://www.jpo.go.jp/system/laws/sesaku/data/download.html)
- [特許情報標準データ仕様書](https://www.jpo.go.jp/system/laws/sesaku/data/data_kozo.html)
- [PGroonga - PostgreSQL日本語全文検索](https://pgroonga.github.io/ja/)
- [WIPO ST.96](https://www.wipo.int/standards/en/st96/)