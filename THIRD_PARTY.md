# 同梱ソフトウェアおよびソースコード

本ドキュメントでは、Paper PDF Viewer の配布物に含まれるソフトウェア、ライセンス、およびソースコードの入手先を記載しています。配布物は、同一バージョンの Paper PDF Viewer のソースコードおよびビルドスクリプトから構築されています。

- Paper PDF Viewer 本体：AGPL-3.0-or-later。[ソースコード](https://github.com/mkto3510/Paper-PDF-Viewer)

**表 1　同梱ソフトウェア**

| ソフトウェア | バージョン | ライセンス | ソースコード |
|---|---|---|---|
| PyMuPDF（MuPDF 1.28.7 および PyMuPDF4LLM を同梱。2.x 以降、PyMuPDF4LLM は PyMuPDF 配布物に含まれており、ライセンスも同じ AGPL-3.0 です。ONNX Layout モデルおよび onnxruntime は同梱されていません） | 2.3 | AGPL-3.0 | [PyMuPDF および MuPDF のリビジョン](https://github.com/pymupdf/PyMuPDF/tree/2.3) |
| PySide6 Essentials および Shiboken6 | 6.12.0 | LGPL-3.0 または GPL | [Qt for Python](https://code.qt.io/cgit/pyside/pyside-setup.git/tag/?h=v6.12.0) |
| Qt 共有ライブラリおよびプラグイン | 6.12.0 | モジュールにより異なる | [Qt モジュール](https://download.qt.io/official_releases/qt/6.12/6.12.0/submodules/) |
| Python | 3.12 | PSF ライセンス | `LICENSES/Python-SOURCE.txt` に記載 |
| PyInstaller ブートローダー | 6.22.3 | GPL-2.0-or-later（PyInstaller の例外付き） | [PyInstaller](https://github.com/pyinstaller/pyinstaller/tree/v6.22.3) |
| PP-DocLayout-S（レイアウト解析モデル） | [d57ac8c](https://huggingface.co/PaddlePaddle/PP-DocLayout-S/tree/d57ac8cee45e9f07c432e5335870bd04535d2014) | Apache-2.0（本文は `LICENSES/paddlepaddle/LICENSE` に記載） | [公式モデル](https://huggingface.co/PaddlePaddle/PP-DocLayout-S) |
| PaddlePaddle | 3.3.1 | Apache-2.0 | [PaddlePaddle](https://github.com/PaddlePaddle/Paddle/tree/v3.3.1) |
| psutil | 7.2.2 | BSD-3-Clause | [psutil](https://github.com/giampaolo/psutil) |
| PyYAML | 6.0.5 | MIT | [PyYAML](https://github.com/yaml/pyyaml) |
| NumPy | 2.3.5 | BSD-3-Clause | [NumPy](https://github.com/numpy/numpy/tree/v2.3.5) |
| OpenCV | 4.10.0.84 | Apache-2.0 | [配布パッケージ](https://github.com/opencv/opencv-python/tree/84) |
| PDF.js の SVG アイコン | 6.5.438 | Apache-2.0 | [オリジナルアイコン](https://github.com/mozilla/pdf.js/tree/v6.5.438/web/images) |
| Inno Setup（インストーラーのみ） | 7 | Inno Setup ライセンス | [Inno Setup](https://github.com/jrsoftware/issrc) |

**表 2　移植されたソースコード**

| オリジナルソフトウェア | ライセンス | 移植先 | ソースコード |
|---|---|---|---|
| SumatraPDF におけるテキスト抽出および選択のルール | GPL-3.0 | `paper_viewer/sumatra.py`、`paper_viewer/selection.py` | [SumatraPDF](https://github.com/sumatrapdfreader/sumatrapdf) |

**注意事項**

- 同梱されている Qt ライブラリは実行時にロードされます。変更してデバッグする際は、互換性のある DLL に置き換えることができます。
- 翻訳に使用されるモデルおよび翻訳サーバー（LM Studio など）は同梱されていません。別途インストールして起動してください。
