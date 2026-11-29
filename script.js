// ---- EDIT THESE ----
const WHATSAPP = "971500000000";   // your number, country code first, no + or spaces
const OWNER_PASSWORD = "cake123";  // change this. Note: it only hides the buttons, it is not real security.
// --------------------
const seed = [
  {id:1,name:"Strawberry Dream",category:"Birthday",flavours:"Vanilla, strawberry cream",price:"From AED 140",desc:"Fluffy vanilla sponge with fresh strawberries and whipped cream.",emoji:"🍓"},
  {id:2,name:"Chocolate Fudge Tower",category:"Birthday",flavours:"Dark chocolate",price:"From AED 160",desc:"Three rich fudge layers with glossy chocolate ganache.",emoji:"🍫"},
  {id:3,name:"Pistachio Rose",category:"Wedding",flavours:"Pistachio, rose",price:"From AED 300",desc:"A soft pistachio cake with rose buttercream and petals.",emoji:"🌹"},
  {id:4,name:"Rainbow Cupcakes",category:"Cupcakes",flavours:"Vanilla, funfetti",price:"AED 60 / half dozen",desc:"Colourful sprinkles baked right into every cupcake.",emoji:"🧁"},
  {id:5,name:"Lotus Cheesecake",category:"Cheesecakes",flavours:"Lotus biscoff",price:"From AED 130",desc:"Creamy baked cheesecake on a crunchy biscuit base.",emoji:"🍰"}
];
let cakes = JSON.parse(localStorage.getItem("cakes") || "null") || seed;
let owner = false, cat = "All", q = "";
const $ = s => document.querySelector(s);
const save = () => localStorage.setItem("cakes", JSON.stringify(cakes));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pic = c => `<div class="pic" ${c.photo ? `style="background-image:url('${c.photo}')"` : ""} role="img" aria-label="${esc(c.name)}">${c.photo ? "" : c.emoji || "🎂"}</div>`;

function render(){
  const cats = ["All", ...new Set(cakes.map(c => c.category))];
  $("#chips").innerHTML = cats.map(c => `<button class="chip" aria-pressed="${c===cat}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  $("#cats").innerHTML = cats.slice(1).map(c => `<option value="${esc(c)}">`).join("");
  const list = cakes.filter(c => (cat==="All" || c.category===cat) && (c.name+c.flavours+c.category).toLowerCase().includes(q));
  $("#grid").innerHTML = list.map(c => `<div style="display:flex;flex-direction:column" class="card" data-id="${c.id}" tabindex="0">${pic(c)}<div class="info"><span class="tag">${esc(c.category)}</span><h3>${esc(c.name)}</h3><p class="price">${esc(c.price)}</p></div>${owner ? `<button class="del" data-del="${c.id}">Delete</button>` : ""}</div>`).join("");
  $("#empty").hidden = list.length > 0;
}
function openDetail(id){
  const c = cakes.find(x => x.id == id); if(!c) return;
  $("#detailBody").innerHTML = `${pic(c)}<span class="tag">${esc(c.category)}</span><h2>${esc(c.name)}</h2><p>${esc(c.desc)}</p><p><b>Flavours:</b> ${esc(c.flavours)}</p><p class="price">${esc(c.price)}</p><a class="btn small" href="#order" onclick="document.querySelector('#detail').close();document.querySelector('[name=cake]').value='${esc(c.name).replace(/'/g,"")}'">Order this cake</a>`;
  $("#detail").showModal();
}
$("#chips").onclick = e => { const b = e.target.closest("[data-cat]"); if(b){ cat = b.dataset.cat; render(); } };
$("#search").oninput = e => { q = e.target.value.toLowerCase(); render(); };
$("#grid").onclick = e => {
  const d = e.target.closest("[data-del]");
  if(d){ if(confirm("Delete this cake?")){ cakes = cakes.filter(c => c.id != d.dataset.del); save(); render(); } return; }
  const c = e.target.closest(".card"); if(c) openDetail(c.dataset.id);
};
$("#grid").onkeydown = e => { if(e.key==="Enter"){ const c = e.target.closest(".card"); if(c) openDetail(c.dataset.id); } };
$("#closeDetail").onclick = () => $("#detail").close();
$("#ownerBtn").onclick = () => {
  if(owner){ owner = false; } else if(prompt("Owner password") === OWNER_PASSWORD){ owner = true; } else return alert("Wrong password.");
  $("#addBtn").hidden = !owner; $("#ownerBtn").textContent = owner ? "Exit owner mode" : "Owner"; render();
};
$("#addBtn").onclick = () => $("#adminDlg").showModal();
$("#closeAdmin").onclick = () => $("#adminDlg").close();
const shrink = file => new Promise(res => {
  if(!file) return res("");
  const r = new FileReader();
  r.onload = () => { const i = new Image(); i.onload = () => {
    const s = Math.min(1, 800 / i.width), cv = document.createElement("canvas");
    cv.width = i.width * s; cv.height = i.height * s; cv.getContext("2d").drawImage(i, 0, 0, cv.width, cv.height);
    res(cv.toDataURL("image/jpeg", .8)); }; i.src = r.result; };
  r.readAsDataURL(file);
});
$("#addForm").onsubmit = async e => {
  e.preventDefault(); const f = new FormData(e.target);
  cakes.unshift({id:Date.now(), name:f.get("name"), category:f.get("category"), flavours:f.get("flavours"), price:f.get("price"), desc:f.get("desc"), photo:await shrink(f.get("photo"))});
  try { save(); } catch { alert("Storage is full. Try a smaller photo or delete a cake."); }
  e.target.reset(); $("#adminDlg").close(); render();
};
$("#orderForm").onsubmit = e => {
  e.preventDefault(); const f = new FormData(e.target);
  const t = `Hi! I'm ${f.get("name")}. I'd like: ${f.get("cake")}. Needed by: ${f.get("date")}. ${f.get("msg")}`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`, "_blank");
};
render();
