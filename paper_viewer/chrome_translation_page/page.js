"use strict";

const [token, language] = location.hash.slice(1).split("/");
const text = language === "ja" ? {
  title: "Chrome の端末内翻訳を準備する",
  button: "言語パックを準備",
  checking: "この言語の組み合わせを確認中…",
  waiting: "この言語の組み合わせを準備するには、インターネット接続が必要な場合があります。",
  downloading: "翻訳の準備中です…",
  ready: "翻訳の準備が整いました。この画面を閉じて、ビューアーで翻訳を実行してください。",
  api_missing: "このバージョンの Chrome では端末内翻訳が提供されていません。Chrome を更新して使用してください。",
  unavailable: "この言語の組み合わせまたは端末では翻訳を利用できません。言語と Chrome の設定を確認してください。",
  invalid_pair: "原文の言語と翻訳先の言語に有効な言語コードを入力してください。",
  setup_failed: "翻訳の準備ができませんでした。インターネット接続を確認して、もう一度お試しください。",
  setup_timeout: "ダウンロードが停止しました。インターネット接続を確認して、もう一度お試しください。",
  disconnected: "ビューアーとの接続が切れました。この画面を閉じて、ビューアーから準備画面を再度開いてください。",
} : {
  title: "Set up Chrome on-device translation",
  button: "Prepare language pack",
  checking: "Checking this language pair…",
  waiting: "Preparing this language pair may require an internet connection.",
  downloading: "Preparing translation…",
  ready: "Translation is ready. Close this window and run the translation in the viewer.",
  api_missing: "This version of Chrome does not provide on-device translation. Update Chrome to use it.",
  unavailable: "Translation is unavailable for this language pair or device. Check the languages and Chrome settings.",
  invalid_pair: "Enter valid language codes for the source and target languages.",
  setup_failed: "Could not prepare translation. Check your internet connection and try again.",
  setup_timeout: "The download stopped progressing. Check your internet connection and try again.",
  disconnected: "The viewer disconnected. Close this window and reopen setup from the viewer.",
};

const setup = document.querySelector("#setup");
const prepare = document.querySelector("#prepare");
const progress = document.querySelector("#progress");
const status = document.querySelector("#status");
const controllers = new Map();
let translations = Promise.resolve();
let closed = false;

async function post(path, data) {
  const response = await fetch(path, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Local connection failed (${response.status})`);
  return response.json();
}

function options(pair) {
  return { sourceLanguage: pair[0], targetLanguage: pair[1] };
}

async function availability(pair) {
  if (typeof Translator !== "function") return "api_missing";
  try {
    const state = await Translator.availability(options(pair));
    if (state === "available") return "";
    if (state === "downloadable" || state === "downloading") return "setup_required";
    return "unavailable";
  } catch (error) {
    return error.name === "RangeError" || error.name === "TypeError" ? "invalid_pair" : "unavailable";
  }
}

async function setupPage(pair) {
  const report = (state, error) => post("/report", { kind: "prepare", state, error });
  document.documentElement.lang = language === "ja" ? "ja" : "en";
  document.title = text.title;
  document.querySelector("#title").textContent = text.title;
  document.querySelector("#pair").textContent = `${pair[0]} → ${pair[1]}`;
  prepare.textContent = text.button;
  status.textContent = text.checking;
  setup.hidden = false;
  await report("waiting");
  const error = await availability(pair);
  if (error && error !== "setup_required") {
    status.textContent = text[error];
    await report("error", error);
    return;
  }
  if (!error) {
    status.textContent = text.ready;
    await report("ready");
    return;
  }

  status.textContent = text.waiting;
  prepare.disabled = false;
  prepare.onclick = async () => {
    prepare.disabled = true;
    progress.hidden = false;
    progress.removeAttribute("value");
    status.textContent = text.downloading;
    const download = new AbortController();
    const stopDownload = () => download.abort(new DOMException("Download timed out", "TimeoutError"));
    let idleTimer = setTimeout(stopDownload, 45000);
    const totalTimer = setTimeout(stopDownload, 180000);
    try {
      const creation = Translator.create({
        ...options(pair),
        signal: download.signal,
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            progress.value = event.loaded;
            status.textContent = `${text.downloading} ${Math.floor(event.loaded * 100)}%`;
            clearTimeout(idleTimer);
            idleTimer = setTimeout(stopDownload, 45000);
          });
        },
      });
      void report("downloading").catch(() => {});
      const translator = await creation;
      translator.destroy();
    } catch (error) {
      progress.hidden = true;
      status.textContent = error.name === "TimeoutError" ? text.setup_timeout : text.setup_failed;
      prepare.disabled = false;
      await report("error", "setup_failed").catch(() => {});
      return;
    } finally {
      clearTimeout(idleTimer);
      clearTimeout(totalTimer);
    }
    progress.value = 1;
    try {
      await report("ready");
      status.textContent = text.ready;
    } catch {
      status.textContent = text.disconnected;
    }
  };
}

async function worker(command, signal) {
  const result = { kind: "result", id: command.id };
  try {
    signal.throwIfAborted();
    result.error = await availability(command.pair);
    if (!result.error && command.kind === "translate") {
      const translator = await Translator.create({ ...options(command.pair), signal });
      try {
        result.translations = [];
        for (const part of command.parts) {
          result.translations.push(await translator.translate(part, { signal }));
        }
      } finally {
        translator.destroy();
      }
    }
  } catch (error) {
    result.error = error.name === "NotAllowedError" ? "setup_required" : "translation_failed";
  }
  if (!signal.aborted) await post("/report", result);
}

function closePage() {
  closed = true;
  for (const controller of controllers.values()) controller.abort();
  window.close();
}

function dispatch(command) {
  if (command.kind === "close") {
    closePage();
  } else if (command.kind === "prepare") {
    void setupPage(command.pair).catch(() => { status.textContent = text.disconnected; });
  } else if (command.kind === "cancel") {
    controllers.get(command.id)?.abort();
  } else {
    const controller = new AbortController();
    controllers.set(command.id, controller);
    const run = () => worker(command, controller.signal).catch(() => {}).finally(() => {
      controllers.delete(command.id);
    });
    if (command.kind === "translate") translations = translations.then(run);
    else void run();
  }
}

async function poll() {
  let failures = 0;
  let ack = 0;
  while (!closed) {
    try {
      const batch = await post("/poll", { ack });
      if (batch.sequence !== ack) {
        for (const command of batch.commands) {
          if (closed) break;
          dispatch(command);
        }
        ack = batch.sequence;
      }
      failures = 0;
    } catch {
      if (++failures === 5) {
        if (setup.hidden) closePage();
        else status.textContent = text.disconnected;
        return;
      }
    }
    if (!closed) await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

if (token) void poll();
