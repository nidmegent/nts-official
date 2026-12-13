import { db } from "./firebase.js";
import {
  collection, getDocs, query, where, orderBy, limit
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const byId = (id) => document.getElementById(id);

// Mobile navigation
const menuToggle = byId("menuToggle");
const mainNav = byId("mainNav");
menuToggle?.addEventListener("click", () => {
  const opened = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(opened));
});
mainNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
}));

// Optional Firestore content. The homepage remains usable when collections are empty.
async function loadNextTournament() {
  try {
    const q = query(
      collection(db, "tournaments"),
      where("status", "in", ["recruiting", "upcoming"]),
      orderBy("date", "asc"),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    const item = snapshot.docs[0].data();
    byId("nextName").textContent = item.name || "NTS TOURNAMENT";
    byId("nextDescription").textContent = item.description || "大会の詳細情報を公開中。";
    byId("nextStatus").textContent = item.status === "recruiting" ? "RECRUITING" : "UPCOMING";

    if (item.date?.toDate) {
      const date = item.date.toDate();
      byId("nextDate").innerHTML = `${date.getFullYear()}.<br>${String(date.getMonth()+1).padStart(2,"0")}/${String(date.getDate()).padStart(2,"0")}`;
    } else if (typeof item.date === "string" && item.date) {
      byId("nextDate").textContent = item.date;
    }
  } catch (error) {
    console.info("NTS: tournament data is not available yet.", error);
  }
}

async function loadLatestNews() {
  const container = byId("latestNews");
  try {
    const q = query(collection(db, "news"), orderBy("createdAt", "desc"), limit(4));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    container.innerHTML = "";
    snapshot.forEach(doc => {
      const item = doc.data();
      const row = document.createElement("a");
      row.className = "news-item";
      row.href = `./news.html?id=${encodeURIComponent(doc.id)}`;

      const date = item.createdAt?.toDate
        ? item.createdAt.toDate().toLocaleDateString("ja-JP")
        : (item.date || "DATE TBA");

      const info = document.createElement("div");
      info.innerHTML = `<div class="news-date">${date}</div>`;
      const body = document.createElement("div");
      const category = document.createElement("span");
      category.className = "news-category";
      category.textContent = item.category || "NEWS";
      const title = document.createElement("div");
      title.className = "news-title";
      title.textContent = item.title || "Untitled";
      body.append(category, title);
      const arrow = document.createElement("span");
      arrow.className = "news-arrow";
      arrow.textContent = "↗";
      row.append(info, body, arrow);
      container.appendChild(row);
    });
  } catch (error) {
    console.info("NTS: news data is not available yet.", error);
  }
}

loadNextTournament();
loadLatestNews();
