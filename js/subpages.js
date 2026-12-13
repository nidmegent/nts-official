import { db } from "./firebase.js";
import { collection, getDocs, query, where, orderBy, limit } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const navToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
navToggle?.addEventListener("click", () => {
  const opened = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(opened));
});

const esc = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateText = value => {
  if (!value) return "日程未発表";
  const d = value?.toDate ? value.toDate() : new Date(value);
  return Number.isNaN(d.getTime()) ? "日程未発表" : d.toLocaleDateString("ja-JP",{year:"numeric",month:"2-digit",day:"2-digit"});
};
function empty(target, message="現在公開されている情報はありません。") {
  if (target) target.innerHTML = `<div class="empty-state">${esc(message)}</div>`;
}
async function loadTournaments() {
  const target = document.querySelector("#tournament-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db,"tournaments"), where("public","==",true), orderBy("date","desc"), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target,"現在、公開中の大会情報はありません。次回開催をお待ちください。");
    target.innerHTML = snap.docs.map(doc => {
      const d=doc.data();
      return `<article class="data-item"><div><span class="tag">${esc(d.statusLabel || "TOURNAMENT")}</span><h3>${esc(d.title || "大会名未設定")}</h3><p>${esc(d.format || "大会形式未設定")} ・ ${esc(d.teams || "募集チーム数未設定")}</p></div><strong>${dateText(d.date)}</strong></article>`;
    }).join("");
  } catch(e) { console.warn("Tournament data could not be loaded:",e); empty(target,"大会情報を読み込めませんでした。公開設定・Firestoreルールをご確認ください。"); }
}
async function loadMatches() {
  const target = document.querySelector("#match-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db,"matches"), where("public","==",true), orderBy("date","desc"), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target,"公開されている試合結果はまだありません。");
    target.innerHTML = snap.docs.map(doc => {
      const d=doc.data();
      return `<article class="data-item"><div><span class="tag">${esc(d.round || "MATCH")}</span><h3>${esc(d.teamA || "TBD")} <b>VS</b> ${esc(d.teamB || "TBD")}</h3><p>${esc(d.map || "MAP未設定")} ・ ${dateText(d.date)}</p></div><strong>${esc(d.score || "結果未登録")}</strong></article>`;
    }).join("");
  } catch(e) { console.warn("Match data could not be loaded:",e); empty(target,"試合結果を読み込めませんでした。"); }
}
async function loadNews() {
  const target = document.querySelector("#news-list");
  if (!target || !db) return;
  try {
    const q = query(collection(db,"news"), where("public","==",true), orderBy("createdAt","desc"), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return empty(target,"現在公開されているお知らせはありません。");
    target.innerHTML = snap.docs.map(doc => {
      const d=doc.data();
      return `<article class="data-item"><div><span class="tag">NEWS</span><h3>${esc(d.title || "お知らせ")}</h3><p>${esc(d.summary || "")}</p></div><strong>${dateText(d.createdAt)}</strong></article>`;
    }).join("");
  } catch(e) { console.warn("News data could not be loaded:",e); empty(target,"お知らせを読み込めませんでした。"); }
}
loadTournaments(); loadMatches(); loadNews();
