"""Fixed error messages that cross module or process boundaries as plain text, in both display languages.

The PDF worker process and the translation service raise errors without knowing the display language,
so each fixed message is written once here as a (Japanese, English) pair and converted when it is shown.
Messages that depend on the run (a server's reply, an operating-system error) are shown as they are.
"""

from .chrome_translation import (
    API_MISSING, BRIDGE_FAILED, CHROME_BUSY, CHROME_EXITED, CHROME_MISSING, CHROME_START_FAILED,
    CHROME_TIMEOUT, INVALID_PAIR, NEEDS_SETUP, SETUP_CLOSED, SETUP_FAILED, TRANSLATION_FAILED, UNAVAILABLE,
)

PAIRS = (
    ("ページを含む PDF を選択してください。", "Select a PDF containing pages."),
    ("注釈が見つかりません。", "Annotation not found."),
    ("別のアプリケーションが PDF を変更しました。「名前を付けて保存」を使用して別の名前で保存してください。",
     "Another application changed the PDF. Save a copy."),
    ("PDF を開けませんでした。", "Could not open the PDF."),
    ("レイアウト解析用の PDF を開けませんでした。", "Could not open the PDF for layout analysis."),
    ("開いている間に PDF の内容が変更されました。", "PDF changed while it was being opened."),
    ("PDF の処理が停止しました。", "PDF processing has stopped."),
    ("PDF の処理が途中で停止しました。アプリを再起動してください。",
     "PDF processing stopped unexpectedly. Restart the app."),
    ("翻訳サービスの URL が正しくありません。", "Invalid translation service URL."),
    ("「設定」で翻訳サービスの URL を確認してください。", "Check the translation service URL in Settings."),
    ("「設定」で翻訳モデルを選択してください。", "Choose a translation model in Settings."),
    ("サービスからモデルの一覧を取得できませんでした。", "The service could not list models."),
    ("訳文が空です。", "Empty translation."),
    ("この言語の組み合わせで Chrome 翻訳を準備してください。", NEEDS_SETUP),
    ("端末内翻訳を使用するには、Google Chrome をインストールしてください。", CHROME_MISSING),
    ("このバージョンの Chrome では端末内翻訳が提供されていません。Chrome を更新して使用してください。", API_MISSING),
    ("この言語の組み合わせまたは端末では翻訳を利用できません。言語と Chrome の設定を確認してください。", UNAVAILABLE),
    ("Chrome 翻訳の言語は、en や ja などの言語コードで指定してください。", INVALID_PAIR),
    ("Chrome 翻訳用のブラウザーを起動できませんでした。", CHROME_START_FAILED),
    ("Chrome 翻訳用のブラウザーが閉じました。もう一度お試しください。", CHROME_EXITED),
    ("先に、現在の Chrome の準備または翻訳を完了してください。", CHROME_BUSY),
    ("Chrome 翻訳用のローカルページを開けませんでした。", BRIDGE_FAILED),
    ("Chrome 翻訳のリクエストがタイムアウトしました。もう一度お試しください。", CHROME_TIMEOUT),
    ("Chrome の準備が完了する前に画面が閉じました。", SETUP_CLOSED),
    ("Chrome でこの言語の組み合わせを準備できませんでした。インターネット接続を確認して、もう一度お試しください。", SETUP_FAILED),
    ("Chrome でこのテキストを翻訳できませんでした。もう一度お試しください。", TRANSLATION_FAILED),
    ("Chrome 翻訳の準備が整いました。翻訳を再試行してください。", "Chrome translation is ready. Retry the translation."),
    ("文書のプロパティを読み込めませんでした。", "Could not read document properties."),
)

TO_ENGLISH = dict(PAIRS)
TO_JAPANESE = {english: japanese for japanese, english in PAIRS}


def localize(language, message):
    """The message in the display language, or unchanged when it is not a known fixed message."""
    if not isinstance(message, str):
        return message
    table = TO_ENGLISH if language == "en" else TO_JAPANESE
    return table.get(message, message)
