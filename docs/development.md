# 開発ガイド

本ドキュメントでは、Paper PDF Viewer をソースから実行し、テストを行い、配布物をビルドする方法について説明します。プログラムの構成については、[architecture.md](architecture.md)を参照してください。

**要点**

- Windows x64 用の Python 3.12 を使用し、プロジェクト内に `.venv` を作成します。
- テストは `tests/check_*.py` の 16 件です。GitHub Actions でも同様のテストが実行されます。
- 配布物は単一のスクリプト `build.ps1` でビルドされます。ポータブル版とインストーラー版は `release` に作成されます。

## 目次

1. [要件](#1-要件)
2. [ソースからの実行](#2-ソースからの実行)
3. [テスト](#3-テスト)
4. [配布物のビルド](#4-配布物のビルド)
5. [測定ツール](#5-測定ツール)
6. [環境変数](#6-環境変数)
7. [リリース手順](#7-リリース手順)
8. [ファイル構成](#8-ファイル構成)

## 1. 要件

| 項目 | バージョン | 目的 |
|---|---|---|
| Windows | 11/10（x64） | 動作環境 |
| Python | 3.12（x64） | 実行およびテスト |
| Inno Setup | 7 | インストーラーのビルドのみ |

Python パッケージは目的に応じて 3 つのファイルに分かれています。各ファイルには、表でその下にあるファイルの内容が含まれています。

| ファイル | 内容 | 目的 |
|---|---|---|
| `requirements-build.txt` | PyInstaller 6.22.3 | 配布物のビルド |
| `requirements-layout.txt` | PaddlePaddle 3.3.1, NumPy 2.3.5, OpenCV 4.10 | レイアウト解析モデルの実行 |
| `requirements.txt` | PySide6-Essentials 6.12.0, PyMuPDF 2.3 | 画面および PDF 処理 |

## 2. ソースからの実行

1. プロジェクトフォルダーに仮想環境を作成し、パッケージをインストールします。

   ```powershell
   py -3.12 -m venv .venv
   ```

   ```powershell
   .\.venv\Scripts\python.exe -m pip install -r requirements-build.txt
   ```

2. レイアウト解析モデル PP-DocLayout-S をダウンロードします。バージョンを固定した公式モデルが `data\models\pp-doclayout-s` に保存され、その内容が SHA-256 で検証されます。

   ```powershell
   .\.venv\Scripts\python.exe .\tools\setup_doclayout.py
   ```

3. アプリを起動します。PDF のパスは省略可能です。

   ```powershell
   .\.venv\Scripts\python.exe .\run_viewer.py
   ```

- モデルや PaddlePaddle がなくてもアプリが起動します。その場合、モデルに基づく除外処理はスキップされ、ルールのみが使用されます。
- `data` フォルダー（設定およびモデル）は Git で管理されません。

## 3. テスト

`tests/check_*.py` は、画面を表示せずに（offscreen で）Qt 上で実行される回帰試験です。1 件ずつ実行し、終了コードが 0 であれば合格です。

```powershell
$env:PYTHONUTF8 = '1'; $env:PYTHONPATH = '.'; $env:QT_QPA_PLATFORM = 'offscreen'; foreach ($test in Get-ChildItem tests\check_*.py) { .\.venv\Scripts\python.exe -B $test.FullName; if ($LASTEXITCODE -ne 0) { "FAILED: $($test.Name)"; break } }
```

**表 1　テスト一覧**

| テスト | チェック項目 |
|---|---|
| `check_viewer.py` | リリース前の全体的な動作（Qt および MuPDF 経由） |
| `check_arrow_navigation.py` | 矢印キーによるページ切り替えとスクロール |
| `check_batch_notes.py` | 注釈一覧での複数選択および 3 種類のまとめて操作 |
| `check_chrome_notes.py` | メニューとツールバー、および注釈数が多い場合の一覧 |
| `check_chrome_translation.py` | Chrome 翻訳の準備、ローカル通信、改行設定、および注釈への翻訳の反映 |
| `check_citations_viewport.py` | 引用へのジャンプ、および表示位置がずれないこと |
| `check_gui_fonts.py` | 各エリアの文字サイズ |
| `check_layout_dialog.py` | 段の読み順、ハイライトの形状、および編集フロー |
| `check_markdown_export.py` | Markdown へのエクスポート |
| `check_model_layout.py` | モデルに基づく除外処理および PDF の読み順の修正 |
| `check_pdf_history.py` | 元に戻す・やり直す、およびファイルを破損させない保存 |
| `check_quick_text.py` | レイアウト解析の前に選択およびレンダリングを開始できること |
| `check_range_selection.py` | ハイライトの両端のハンドル、およびページをまたぐ選択 |
| `check_reference_navigation.py` | 図表へのジャンプ、見出しの検出、および色操作 |
| `check_table_fuzzy.py` | 表のコピーおよびあいまい検索 |
| `check_review_regressions.py` | 下書き、手で書いた注釈、および無効な翻訳レスポンス |

**GitHub Actions**（`.github/workflows/windows-checks.yml`）

| ジョブ | 実行時 | 説明 |
|---|---|---|
| `regression` | プルリクエストおよび `main` へのプッシュ | `requirements.txt` のみをインストールし、上記のテストを実行 |
| `package` | プルリクエスト | `build.ps1` で配布物をビルドし、アプリをインストールして起動を確認 |

## 4. 配布物のビルド

```powershell
.\build.ps1
```

`build.ps1` は以下の手順を順に実行します。いずれかのステップで失敗した場合は停止します。

1. `paper_viewer/__init__.py` の `VERSION` を読み取ります（形式は `0.3.0` のような 3 つの数字）。
2. `tools/setup_doclayout.py` でモデルを準備します。
3. PyInstaller を使用して、`dist\PaperPdfViewer` に実行ファイルとその関連ファイルを作成します。
4. `tools/collect_licenses.py` でライセンステキストを収集し、`README.md` をコピーします。
5. ポータブル版の ZIP ファイルを作成し、`tools/smoke-portable.ps1` で展開して自己診断（`--smoke-test`）を実行します。
6. Inno Setup でインストーラーを作成します。

**表 2　`build.ps1` のオプション**

| オプション | 説明 |
|---|---|
| `-PythonPath <パス>` | `.venv` 以外の Python を使用 |
| `-IsccPath <パス>` | Inno Setup の `ISCC.exe` の場所。既定の場所にない場合に指定 |
| `-PortableOnly` | ポータブル版のみをビルド |

**作成されるファイル**（`release` フォルダー）

- `PaperPdfViewer-<版>-portable.zip`
- `PaperPdfViewer-<版>-setup.exe`

## 5. 測定ツール

`tools/` の測定ツールは、リポジトリにない実際の論文の PDF を用いて精度と速度を測定します。そのため、CI では実行されません。

**表 3　測定ツール**

| ツール | 測定項目 |
|---|---|
| `dump_analysis.py` | 行の種類および読み順の判定結果。変更前後の出力を比較し、他の文書の結果が変わらないことを確認 |
| `measure_citations.py` | 本文中の引用のうち、参考文献に結び付いた数 |
| `measure_figures.py` | 図表への参照のうち、見出しに結び付いた数 |
| `compare_figure_nearby.py` | 付近の図表のみを検索する場合と、文書全体を検索する場合で結果が同一であるか |
| `scan_superscripts.py` | 上付き数字の引用として検出された内容 |
| `measure_latency.py` | 参考文献と図表の索引の構築に要する時間 |
| `measure_click.py` | 引用をクリックしてから表示が移動するまでの時間 |

多くのツールは、PDF のリスト（マニフェスト）を JSON 形式で受け取ります。各項目には `key`（識別名）、`batch`（グループ番号）、および `path`（PDF の場所）が含まれます。

```json
[{"key": "smith2020", "batch": 1, "path": "D:/papers/smith2020.pdf"}]
```

```powershell
.\.venv\Scripts\python.exe .\tools\dump_analysis.py --manifest manifest.json --batch 1 2 --out before.jsonl
```

`--help` を使用して、各ツールの詳細な説明を表示します。

## 6. 環境変数

| 環境変数 | 説明 |
|---|---|
| `PAPER_PDF_VIEWER_DATA_DIR` | 設定およびバックアップ用のフォルダーを指定 |
| `PAPER_PDF_VIEWER_LAYOUT_MODEL_DIR` | レイアウト解析モデルのフォルダーを指定 |
| `QT_QPA_PLATFORM=offscreen` | 画面を表示せずに実行（テスト用） |
| `PYTHONUTF8=1` | 文字エンコーディングを UTF-8 に設定（テスト用） |

## 7. リリース手順

1. `paper_viewer/__init__.py` の `VERSION` を上げます。
2. [CHANGELOG.md](../CHANGELOG.md) に変更内容を記述します。
3. 利用者向けの変更がある場合は、[README.md](../README.md) を修正します。`README.md` は配布物に含まれます。
4. 同梱ソフトウェアのバージョンが変更された場合は、[THIRD_PARTY.md](../THIRD_PARTY.md) を修正します。
5. すべてのテストに合格したことを確認し、`.\build.ps1` で配布物を構築します。
6. プルリクエストを作成し、GitHub Actions が合格した後に `main` にマージします。
7. `v<版>` タグを追加し、`release` 内の 2 ファイルを GitHub のリリースにアップロードします。

## 8. ファイル構成

| 場所 | 内容 |
|---|---|
| `paper_viewer/` | アプリのソースコード（[architecture.md](architecture.md) を参照） |
| `paper_viewer/icons/` | PDF.js のアイコンおよびアプリのアイコン |
| `run_viewer.py` | 起動の入り口 |
| `tests/` | 回帰試験 |
| `tools/` | モデルのダウンロード、ライセンス収集、配布物の確認、測定ツール |
| `installer/` | Inno Setup の設定（`PaperPdfViewer.iss`） |
| `licenses/` | 配布物に含まれるライセンステキスト |
| `build.ps1` | 配布物を構築するスクリプト |
| `docs/` | 開発者向けドキュメント |
