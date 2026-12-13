import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp, query, orderBy } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = s => document.querySelector(s);
const loginPanel=$("#login-panel"), dashboard=$("#dashboard"), loginError=$("#login-error"), message=$("#dashboard-message");
let activeUser=null;
const collections = {
  tournaments:{form:"#tournament-form",list:"#tournaments-admin-list",title:d=>d.title||"大会名未設定",sub:d=>`${d.statusLabel||"STATUS未設定"} / ${d.public?"公開":"非公開"}`},
  matches:{form:"#match-form",list:"#matches-admin-list",title:d=>`${d.teamA||"TBD"} vs ${d.teamB||"TBD"}`,sub:d=>`${d.score||"スコア未登録"} / ${d.public?"公開":"非公開"}`},
  news:{form:"#news-form",list:"#news-admin-list",title:d=>d.title||"お知らせ",sub:d=>d.public?"公開":"非公開"}
};
const esc = v => String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function setMessage(text,type="ok"){message.textContent=text;message.className=`message ${type}`;}
function setLoggedIn(user){loginPanel.hidden=!!user;dashboard.hidden=!user;$("#logout-btn").hidden=!user;$("#admin-email").textContent=user?.email||"";}
function formValues(form){
  const fd=new FormData(form), out={};
  for(const [k,v] of fd.entries()){ if(k==="docId") continue; out[k]=v; }
  out.public=form.elements.public.checked;
  if(form.elements.date){out.date=form.elements.date.value?Timestamp.fromDate(new Date(`${form.elements.date.value}T12:00:00`)):null;}
  if(form.id==="news-form") out.createdAt=serverTimestamp();
  return out;
}
function populateForm(form,data,id){
  form.reset();form.elements.docId.value=id;
  for(const [k,v] of Object.entries(data)){
    const el=form.elements[k]; if(!el) continue;
    if(k==="public"){el.checked=!!v;continue;}
    if(k==="date"){const d=v?.toDate?v.toDate():v?new Date(v):null;el.value=d&&!Number.isNaN(d.getTime())?d.toISOString().slice(0,10):"";continue;}
    if(typeof v==="string"||typeof v==="number")el.value=v;
  }
  form.scrollIntoView({behavior:"smooth",block:"center"});
}
async function isAdmin(user){
  const snap=await getDoc(doc(db,"admins",user.uid));
  return snap.exists() && snap.data().active !== false;
}
async function loadCollection(name){
  const cfg=collections[name], target=$(cfg.list);
  target.innerHTML="<div class='empty-state'>読み込み中...</div>";
  try{
    const snap=await getDocs(query(collection(db,name),orderBy(name==="news"?"createdAt":"date","desc")));
    if(snap.empty){target.innerHTML="<div class='empty-state'>登録データはありません。</div>";return;}
    target.innerHTML=snap.docs.map(d=>{
      const data=d.data();
      return `<article class="admin-item"><div><strong>${esc(cfg.title(data))}</strong><small>${esc(cfg.sub(data))}</small></div><div class="item-actions"><button data-edit="${esc(d.id)}">編集</button><button class="delete" data-delete="${esc(d.id)}">削除</button></div></article>`;
    }).join("");
    target.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",async()=>{
      const snap=await getDoc(doc(db,name,b.dataset.edit));if(snap.exists())populateForm($(cfg.form),snap.data(),snap.id);
    }));
    target.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",async()=>{
      if(!confirm("このデータを削除しますか？"))return;
      try{await deleteDoc(doc(db,name,b.dataset.delete));setMessage("削除しました。");await loadCollection(name);}
      catch(e){setMessage("削除に失敗しました。権限や接続を確認してください。","error");console.error(e);}
    }));
  }catch(e){console.error(e);target.innerHTML="<div class='empty-state'>読み込みに失敗しました。Firestoreルール・インデックスを確認してください。</div>";}
}
Object.entries(collections).forEach(([name,cfg])=>{
  const form=$(cfg.form);
  form.addEventListener("reset",()=>setTimeout(()=>{form.elements.docId.value="";},0));
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const button=form.querySelector('[type="submit"]');button.disabled=true;
    try{
      const id=form.elements.docId.value;
      const data=formValues(form);
      if(id){delete data.createdAt;await updateDoc(doc(db,name,id),data);}
      else{await addDoc(collection(db,name),data);}
      form.reset();form.elements.docId.value="";
      setMessage("保存しました。");await loadCollection(name);
    }catch(err){console.error(err);setMessage("保存に失敗しました。Firestoreルールを確認してください。","error");}
    finally{button.disabled=false;}
  });
});
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===btn));
  document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("active",x.id===`panel-${btn.dataset.tab}`));
}));
$("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();loginError.textContent="";
  try{await signInWithEmailAndPassword(auth,$("#email").value.trim(),$("#password").value);}
  catch(err){console.error(err);loginError.textContent="ログインできませんでした。メールアドレスとパスワードを確認してください。";}
});
$("#logout-btn").addEventListener("click",()=>signOut(auth));
onAuthStateChanged(auth,async user=>{
  activeUser=user;
  if(!user){setLoggedIn(null);return;}
  try{
    if(!(await isAdmin(user))){await signOut(auth);setLoggedIn(null);loginError.textContent="このアカウントには管理者権限がありません。";return;}
    setLoggedIn(user);await Promise.all(Object.keys(collections).map(loadCollection));
  }catch(e){console.error(e);await signOut(auth);setLoggedIn(null);loginError.textContent="管理者権限を確認できません。Firestoreルールを確認してください。";}
});
