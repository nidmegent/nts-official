import { db } from "./firebase.js";
import { collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const navToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
navToggle?.addEventListener("click", () => {
  const opened = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(opened));
});

const esc = (value = "") => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const toDate = value => {
  if (!value) return null;
  const d = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const dateText = value => {
  const d = toDate(value);
  return d ? d.toLocaleDateString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit" }) : "日程未発表";
};

// Firestoreの複合インデックスに依存しないよう、取得後にブラウザ側で並び替えます。
function sortByDate(docs, field, direction = "desc") {
  return [...docs].sort((a, b) => {
    const da = toDate(a.data()?.[field])?.getTime() ?? 0;
    const db = toDate(b.data()?.[field])?.getTime() ?? 0;
    return direction === "asc" ? da - db : db - da;
  });
}

function empty(target, message = "現在公開されている情報はありません。") {
  if (target) target.innerHTML = `<div class="empty-state">${esc(message)}</div>`;
}

function showLoadError(target, label, error) {
  console.error(`${label} data could not be loaded:`, error);
  if (error?.code === "permission-denied") {
    empty(target, `${label}を読み込む権限がありません。Firestoreルールで公開データの読み取りを許可してください。`);
  } else {
    empty(target, `${label}を読み込めませんでした。ブラウザの開発者ツール Console でエラーをご確認ください。`);
  }
}

async function loadTournaments() {
  const target = document.querySelector("#tournament-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db, "tournaments"), where("public", "==", true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target, "現在、公開中の大会情報はありません。次回開催をお待ちください。");

    target.innerHTML = sortByDate(snap.docs, "date").map(item => {
      const d = item.data();
      return `<article class="data-item"><div><span class="tag">${esc(d.statusLabel || "TOURNAMENT")}</span><h3>${esc(d.title || "大会名未設定")}</h3><p>${esc(d.format || "大会形式未設定")} ・ ${esc(d.teams || "募集チーム数未設定")}</p></div><strong>${dateText(d.date)}</strong></article>`;
    }).join("");
  } catch (e) {
    showLoadError(target, "大会情報", e);
  }
}

async function loadMatches() {
  const target = document.querySelector("#match-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db, "matches"), where("public", "==", true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target, "公開されている試合結果はまだありません。");

    target.innerHTML = sortByDate(snap.docs, "date").map(item => {
      const d = item.data();
      return `<article class="data-item"><div><span class="tag">${esc(d.round || "MATCH")}</span><h3>${esc(d.teamA || "TBD")} <b>VS</b> ${esc(d.teamB || "TBD")}</h3><p>${esc(d.map || "MAP未設定")} ・ ${dateText(d.date)}</p></div><strong>${esc(d.score || "結果未登録")}</strong></article>`;
    }).join("");
  } catch (e) {
    showLoadError(target, "試合結果", e);
  }
}

function ensureNewsModal() {
  if (document.querySelector("#news-modal")) return;
  const modal = document.createElement("div");
  modal.id = "news-modal";
  modal.className = "news-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="news-modal-backdrop" data-news-close></div>
    <section class="news-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="news-modal-title">
      <button type="button" class="news-modal-close" aria-label="閉じる" data-news-close>×</button>
      <span class="tag">NEWS</span>
      <time class="news-modal-date" id="news-modal-date"></time>
      <h2 id="news-modal-title"></h2>
      <div class="news-modal-content" id="news-modal-content"></div>
    </section>`;
  document.body.appendChild(modal);
}

function openNewsModal(index) {
  const item = window.ntsNewsItems?.[index];
  const modal = document.querySelector("#news-modal");
  if (!item || !modal) return;
  document.querySelector("#news-modal-title").textContent = item.title;
  document.querySelector("#news-modal-date").textContent = item.date;
  document.querySelector("#news-modal-content").textContent = item.summary;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modal.querySelector(".news-modal-close")?.focus();
}

function closeNewsModal() {
  const modal = document.querySelector("#news-modal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
}

document.addEventListener("click", event => {
  const newsButton = event.target.closest("[data-news-index]");
  if (newsButton) openNewsModal(Number(newsButton.dataset.newsIndex));
  if (event.target.closest("[data-news-close]")) closeNewsModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeNewsModal();
});

async function loadNews() {
  const target = document.querySelector("#news-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db, "news"), where("public", "==", true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target, "現在公開されているお知らせはありません。");

    target.innerHTML = sortByDate(snap.docs, "createdAt").map((item, index) => {
      const d = item.data();
      const title = d.title || "お知らせ";
      const summary = d.summary || "詳細情報はありません。";
      return `<button type="button" class="data-item news-item-button" data-news-index="${index}" aria-haspopup="dialog">
        <span class="news-item-main"><span class="tag">NEWS</span><h3>${esc(title)}</h3><span class="news-summary-preview">${esc(summary)}</span><span class="news-read-more">続きを読む <b>↗</b></span></span>
        <strong>${dateText(d.createdAt)}</strong>
      </button>`;
    }).join("");

    // ポップアップ用データを保持（HTMLへ直接埋め込まず、クリック時に安全に表示）
    window.ntsNewsItems = sortByDate(snap.docs, "createdAt").map(item => {
      const d = item.data();
      return { title: d.title || "お知らせ", summary: d.summary || "詳細情報はありません。", date: dateText(d.createdAt) };
    });
    ensureNewsModal();
  } catch (e) {
    showLoadError(target, "お知らせ", e);
  }
}

loadTournaments();
loadMatches();
loadNews();
