/*
 * Cake N More - Firebase app
 *
 * BEFORE USE:
 * Replace the firebaseConfig object below with the Web App keys from
 * Firebase Console. Do not put passwords in this file.
 */

const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_PROJECT.firebaseapp.com",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_PROJECT.appspot.com",
  messagingSenderId: "PASTE_YOUR_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>'"]/g, (character) => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[character]));

const sampleCakes = [
  { name:"Blush Birthday", description:"Vanilla sponge, raspberry preserve and silky vanilla buttercream.", price:180, category:"Birthday", available:true, imageUrl:"https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85" },
  { name:"Rose Garden Wedding", description:"Elegant tiered vanilla cake finished with soft sugar roses.", price:650, category:"Wedding", available:true, imageUrl:"https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=900&q=85" },
  { name:"Lavender Petal", description:"Light lavender sponge with blueberry cream and edible petals.", price:220, category:"Custom", available:true, imageUrl:"https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=900&q=85" },
  { name:"Berry Cupcake Box", description:"Six delicate vanilla cupcakes topped with berries and cream.", price:90, category:"Cupcakes", available:true, imageUrl:"https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=900&q=85" },
  { name:"Mint Chocolate Dream", description:"Dark chocolate layers balanced with fresh mint cream.", price:260, category:"Birthday", available:true, imageUrl:"https://images.unsplash.com/photo-1603532648955-039310d9ed75?auto=format&fit=crop&w=900&q=85" },
  { name:"Golden Celebration", description:"A bespoke luxury cake with caramel layers and gold accents.", price:520, category:"Custom", available:true, imageUrl:"https://images.unsplash.com/photo-1557979619-445218f326b9?auto=format&fit=crop&w=900&q=85" }
];

let cakes = [];
let orders = [];
let activeCategory = "All";
let cakeQuery = "";
let salesQuery = "";
let dateFilter = "";

const seedCakes = async () => {
  const snapshot = await db.collection("cakes").limit(1).get();
  if (snapshot.empty) {
    const batch = db.batch();
    sampleCakes.forEach((cake) => {
      const ref = db.collection("cakes").doc();
      batch.set(ref, { ...cake, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    });
    await batch.commit();
  }
};

const setupSocialLinks = () => {
  // Replace these placeholders with your real details.
  $("#whatsappLink").href = "https://wa.me/971581962396";
  $("#instagramLink").href = "https://instagram.com/cakenmore";
};

const renderCakes = () => {
  const categories = ["All", ...new Set(cakes.map((cake) => cake.category).filter(Boolean))];
  $("#categoryFilters").innerHTML = categories.map((category) => `<button class="filter-chip ${category === activeCategory ? "active" : ""}" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("");

  const filtered = cakes.filter((cake) => {
    const matchesCategory = activeCategory === "All" || cake.category === activeCategory;
    const searchable = `${cake.name} ${cake.description} ${cake.category}`.toLowerCase();
    return matchesCategory && searchable.includes(cakeQuery.toLowerCase());
  });

  $("#cakeGrid").innerHTML = filtered.map((cake) => `
    <article class="cake-card reveal visible">
      <div class="cake-photo" style="${cake.imageUrl ? `background-image:url('${escapeHTML(cake.imageUrl)}')` : ""}">${cake.imageUrl ? "" : "🎂"}</div>
      <div class="cake-card-body">
        <span class="eyebrow">${escapeHTML(cake.category)}</span><h3>${escapeHTML(cake.name)}</h3>
        <p>${escapeHTML(cake.description)}</p>
        <div class="cake-card-footer"><span class="cake-price">AED ${Number(cake.price).toLocaleString()}</span><span class="availability ${cake.available ? "" : "sold-out"}">${cake.available ? "Available" : "Sold out"}</span></div>
        <button class="button button-primary full" style="margin-top:16px" data-order="${cake.id}" ${cake.available ? "" : "disabled"}>Order</button>
      </div>
    </article>`).join("");

  $("#cakeEmpty").hidden = filtered.length !== 0;
  $("#orderCakeSelect").innerHTML = cakes.filter((cake) => cake.available).map((cake) => `<option value="${cake.id}">${escapeHTML(cake.name)} — AED ${Number(cake.price)}</option>`).join("");
};

const subscribeToCakes = () => {
  db.collection("cakes").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
    cakes = snapshot.docs.map((doc) => ({ id:doc.id, ...doc.data() }));
    renderCakes();
    renderOwnerCakes();
  });
};

const renderOwnerCakes = () => {
  $("#ownerCakeList").innerHTML = cakes.map((cake) => `
    <article class="owner-cake-row">
      ${cake.imageUrl ? `<img src="${escapeHTML(cake.imageUrl)}" alt="${escapeHTML(cake.name)}">` : `<div style="width:80px;height:80px;display:grid;place-items:center;font-size:2rem">🎂</div>`}
      <div><strong>${escapeHTML(cake.name)}</strong><div style="font-size:.75rem">AED ${Number(cake.price)} · ${escapeHTML(cake.category)} · ${cake.available ? "Available" : "Sold out"}</div></div>
      <div class="owner-actions"><button class="small-button" data-edit="${cake.id}">Edit</button><button class="small-button" data-toggle="${cake.id}">${cake.available ? "Sold out" : "Available"}</button><button class="small-button" data-delete-cake="${cake.id}">Delete</button></div>
    </article>`).join("");
};

const subscribeToOrders = () => {
  db.collection("orders").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
    orders = snapshot.docs.map((doc) => ({ id:doc.id, ...doc.data() }));
    renderSales();
  });
};

const renderSales = () => {
  const filtered = orders.filter((order) => {
    const searchText = `${order.customerName} ${order.phone} ${order.cakeName}`.toLowerCase();
    const matchesSearch = searchText.includes(salesQuery.toLowerCase());
    const matchesDate = !dateFilter || order.pickupDate === dateFilter;
    return matchesSearch && matchesDate;
  });

  $("#salesBody").innerHTML = filtered.map((order) => `
    <tr><td>${escapeHTML(order.pickupDate || "—")}</td><td>${escapeHTML(order.customerName)}</td><td>${escapeHTML(order.phone)}</td><td>${escapeHTML(order.cakeName)}</td><td>${Number(order.quantity)}</td><td>AED ${Number(order.total).toLocaleString()}</td><td><select class="status-select" data-status="${order.id}"><option ${order.status === "New" ? "selected" : ""}>New</option><option ${order.status === "Preparing" ? "selected" : ""}>Preparing</option><option ${order.status === "Delivered" ? "selected" : ""}>Delivered</option></select></td><td><button class="small-button" data-delete-order="${order.id}">Delete</button></td></tr>`).join("");

  const total = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  $("#totalSales").textContent = `AED ${total.toLocaleString()}`;
  $("#orderCount").textContent = orders.length;

  const totalsByCake = {};
  orders.forEach((order) => { totalsByCake[order.cakeName] = (totalsByCake[order.cakeName] || 0) + Number(order.quantity || 0); });
  const best = Object.entries(totalsByCake).sort((a, b) => b[1] - a[1])[0];
  $("#bestCake").textContent = best ? best[0] : "—";
};

$("#ownerNavBtn").addEventListener("click", () => {
  if (auth.currentUser) $("#ownerArea").hidden = false;
  else $("#loginModal").showModal();
});

$("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  $("#loginError").textContent = "";
  try { await auth.signInWithEmailAndPassword(form.get("email"), form.get("password")); }
  catch (error) { $("#loginError").textContent = "Login failed. Check the email and password."; }
});

auth.onAuthStateChanged((user) => {
  if (user) { $("#loginModal").close(); $("#ownerArea").hidden = false; }
  else $("#ownerArea").hidden = true;
});

$("#logoutBtn").addEventListener("click", () => auth.signOut());

$("#orderForm").addEventListener("submit", async (event) => {
  event.preventEvent?.();
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const cake = cakes.find((item) => item.id === form.get("cakeId"));
  if (!cake) return;
  const quantity = Number(form.get("quantity"));
  try {
    await db.collection("orders").add({
      customerName:form.get("customerName"), phone:form.get("phone"), cakeId:cake.id,
      cakeName:cake.name, quantity, pickupDate:form.get("date"), notes:form.get("notes") || "",
      total:Number(cake.price) * quantity, status:"New", createdAt:firebase.firestore.FieldValue.serverTimestamp()
    });
    event.currentTarget.reset(); $("#orderModal").close(); alert("Thank you! Your order has been received.");
  } catch (error) { alert("We couldn't save your order. Please try again."); }
});

$("#cakeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  $("#cakeError").textContent = "";
  try {
    let imageUrl = form.get("imageUrl") || "";
    const file = form.get("photo");
    if (file && file.size) {
      const storagePath = `cakes/${Date.now()}-${file.name}`;
      const upload = await storage.ref(storagePath).put(file);
      imageUrl = await upload.ref.getDownloadURL();
    }
    const data = { name:form.get("name"), description:form.get("description"), price:Number(form.get("price")), category:form.get("category"), available:form.get("available") === "true", imageUrl };
    const id = form.get("id");
    if (id) await db.collection("cakes").doc(id).update(data);
    else await db.collection("cakes").add({ ...data, createdAt:firebase.firestore.FieldValue.serverTimestamp() });
    event.currentTarget.reset(); $("#cakeModal").close();
  } catch (error) { $("#cakeError").textContent = "Could not save the cake. Check Firebase Storage permissions."; }
});

$("#categoryFilters").addEventListener("click", (event) => { const button = event.target.closest("[data-category]"); if (button) { activeCategory = button.dataset.category; renderCakes(); } });
$("#cakeSearch").addEventListener("input", (event) => { cakeQuery = event.target.value; renderCakes(); });
$("#cakeGrid").addEventListener("click", (event) => { const button = event.target.closest("[data-order]"); if (button) { $("#orderCakeSelect").value = button.dataset.order; $("#orderModal").showModal(); } });
$("#addCakeBtn").addEventListener("click", () => { $("#cakeForm").reset(); $("#cakeForm").elements.id.value = ""; $("#cakeFormTitle").textContent = "Add a cake"; $("#cakeModal").showModal(); });

$("#ownerCakeList").addEventListener("click", async (event) => {
  const edit = event.target.closest("[data-edit]");
  const toggle = event.target.closest("[data-toggle]");
  const deleteCake = event.target.closest("[data-delete-cake]");
  if (edit) { const cake = cakes.find((item) => item.id === edit.dataset.edit); if (!cake) return; $("#cakeForm").elements.id.value = cake.id; $("#cakeForm").elements.name.value = cake.name; $("#cakeForm").elements.description.value = cake.description; $("#cakeForm").elements.price.value = cake.price; $("#cakeForm").elements.category.value = cake.category; $("#cakeForm").elements.available.value = String(cake.available); $("#cakeForm").elements.imageUrl.value = cake.imageUrl || ""; $("#cakeFormTitle").textContent = "Edit cake"; $("#cakeModal").showModal(); }
  if (toggle) { const cake = cakes.find((item) => item.id === toggle.dataset.toggle); if (cake) await db.collection("cakes").doc(cake.id).update({ available:!cake.available }); }
  if (deleteCake && confirm("Delete this cake?")) await db.collection("cakes").doc(deleteCake.dataset.deleteCake).delete();
});

$("#salesSearch").addEventListener("input", (event) => { salesQuery = event.target.value; renderSales(); });
$("#dateFilter").addEventListener("input", (event) => { dateFilter = event.target.value; renderSales(); });
$("#salesBody").addEventListener("change", async (event) => { if (event.target.dataset.status) await db.collection("orders").doc(event.target.dataset.status).update({ status:event.target.value }); });
$("#salesBody").addEventListener("click", async (event) => { const button = event.target.closest("[data-delete-order]"); if (button && confirm("Delete this order?")) await db.collection("orders").doc(button.dataset.deleteOrder).delete(); });

document.querySelectorAll("[data-owner-tab]").forEach((button) => button.addEventListener("click", () => { document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active")); document.querySelectorAll(".owner-tab").forEach((tab) => tab.classList.remove("active")); button.classList.add("active"); $("#" + button.dataset.ownerTab).classList.add("active"); }));
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => $("#" + button.dataset.close).close()));
$("#menuToggle").addEventListener("click", () => { $("#mainNav").classList.toggle("open"); $("#menuToggle").setAttribute("aria-expanded", $("#mainNav").classList.contains("open")); });

const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add("visible"); }), { threshold:.12 });
document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const start = async () => {
  $("#year").textContent = new Date().getFullYear();
  setupSocialLinks();
  try { await seedCakes(); await subscribeToCakes(); if (auth.currentUser) subscribeToOrders(); }
  catch (error) { console.error("Firebase setup error:", error); $("#cakeGrid").innerHTML = `<p class="empty-state">Firebase is not configured yet. Add your Firebase keys in app.js.</p>`; }
};

auth.onAuthStateChanged((user) => { if (user) subscribeToOrders(); });
start();
