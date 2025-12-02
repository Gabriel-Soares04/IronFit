// === IRONFIT - FIREBASE EDITION (FINAL COMPLETO) ===

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, doc, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// SUAS CHAVES (Configurado para ironfit-9e728)
const firebaseConfig = {
  apiKey: "AIzaSyAwRBlg0rkTGZCA-tJQH8iSaU-nyNLDeYM",
  authDomain: "ironfit-9e728.firebaseapp.com",
  databaseURL: "https://ironfit-9e728-default-rtdb.firebaseio.com",
  projectId: "ironfit-9e728",
  storageBucket: "ironfit-9e728.firebasestorage.app",
  messagingSenderId: "907971519316",
  appId: "1:907971519316:web:672c8ccb90bb93cdc21ec1",
  measurementId: "G-8SP2FZ4M8D"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const produtosCollection = collection(db, "produtos");

let products = [];
let idParaEditar = null;

// === FUNÇÕES DE NOTIFICAÇÃO (TOAST) ===
function showToast(mensagem, tipo = "success") {
    const toast = document.getElementById("toast");
    if (!toast) return; 

    toast.innerText = mensagem;
    toast.className = ""; 
    toast.classList.add(tipo); 
    toast.classList.add("show");

    setTimeout(() => { 
        toast.classList.remove("show"); 
    }, 3000);
}

// === ADICIONAR PRODUTO (SALVAR/EDITAR) ===
window.addProduct = async () => {
    const name = document.getElementById("name").value;
    const price = document.getElementById("price").value;
    const desc = document.getElementById("desc").value;
    let img = document.getElementById("imgFinal").value;

    if (!name || !price) return alert("Preencha Nome e Preço!");
    if (!img) img = "https://via.placeholder.com/300?text=Sem+Imagem";
    
    // Validação de tamanho (aprox 1MB)
    if (img.length > 1000000) return alert("⚠️ IMAGEM MUITO GRANDE!\nO banco grátis não aceita.\nUse um Link (URL) ou imagem menor.");

    const btnSubmit = document.querySelector("button[onclick='addProduct()']");
    if(btnSubmit) { btnSubmit.innerText = "Salvando..."; btnSubmit.disabled = true; }

    try {
        if (idParaEditar) {
            // MODO EDIÇÃO
            const produtoRef = doc(db, "produtos", idParaEditar);
            await updateDoc(produtoRef, { name, price, desc, img });
            showToast("Produto atualizado!", "success");
            idParaEditar = null;
        } else {
            // MODO CRIAÇÃO
            await addDoc(produtosCollection, { name, price, desc, img });
            showToast("Produto cadastrado!", "success");
        }
        setTimeout(() => window.location.reload(), 1000);
    } catch (e) {
        console.error(e);
        alert("Erro: " + e.message);
        if(btnSubmit) { btnSubmit.innerText = idParaEditar ? "SALVAR ALTERAÇÕES" : "ADICIONAR PRODUTO"; btnSubmit.disabled = false; }
    }
}

// PREPARAR EDIÇÃO
window.editProduct = (index) => {
    const p = products[index];
    document.getElementById("name").value = p.name;
    document.getElementById("price").value = p.price;
    document.getElementById("desc").value = p.desc;
    document.getElementById("imgFinal").value = p.img;
    document.getElementById("previewContainer").innerHTML = `<img src="${p.img}">`;
    document.getElementById("urlInput").value = ""; 

    idParaEditar = p.id_firebase;
    const btnSubmit = document.querySelector("button[onclick='addProduct()']");
    if(btnSubmit) {
        btnSubmit.innerText = "SALVAR ALTERAÇÕES";
        btnSubmit.style.backgroundColor = "#333"; // Cinza escuro do tema novo
        btnSubmit.style.borderColor = "#666";
    }
    const formContainer = document.querySelector(".admin-form-container");
    if(formContainer) formContainer.classList.add("editing");
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// EXCLUIR PRODUTO
window.deleteProduct = async (index) => {
    const p = products[index];
    showConfirmModal("EXCLUIR?", `Apagar "${p.name}"?`, async () => {
        try {
            await deleteDoc(doc(db, "produtos", p.id_firebase));
            showToast("Excluído!", "error");
            setTimeout(() => window.location.reload(), 1000);
        } catch (e) { alert(e.message); }
    });
}

// === CARREGAR PRODUTOS ===
async function loadProducts() {
    const grid = document.querySelector(".product-grid");
    if(grid) grid.innerHTML = '<p style="color:white;text-align:center;margin-top:20px">Carregando...</p>';
    try {
        const q = await getDocs(produtosCollection);
        products = [];
        q.forEach((d) => products.push({ id_firebase: d.id, ...d.data() }));
        renderProducts();
    } catch (e) { console.error(e); if(grid) grid.innerHTML='<p style="color:white">Erro de conexão.</p>'; }
}

function renderProducts() {
    const grid = document.querySelector(".product-grid");
    if (!grid) return;
    grid.innerHTML = "";
    const adminMode = window.location.pathname.includes("admin");

    if (products.length === 0) { grid.innerHTML = '<p style="text-align:center;color:#777;width:100%">Nenhum produto.</p>'; return; }

    products.forEach((p, index) => {
        const botoesAdmin = `<button class="btn edit" onclick="editProduct(${index})" style="margin-right:5px">Editar</button><button class="btn del" onclick="deleteProduct(${index})">Excluir</button>`;
        const botaoCliente = `<button class="btn add" onclick="addToCart(${index})">Adicionar</button>`;

        grid.innerHTML += `
            <div class="product-card">
                <img src="${p.img}" onerror="this.src='https://via.placeholder.com/300'">
                <h3>${p.name}</h3>
                <p>${p.desc}</p>
                <p><strong>R$ ${parseFloat(p.price).toFixed(2)}</strong></p>
                <div class="buttons">${adminMode ? botoesAdmin : botaoCliente}</div>
            </div>`;
    });
}

// === CARRINHO INTELIGENTE ===
let cart = JSON.parse(localStorage.getItem("cart")) || [];

function saveCart() { localStorage.setItem("cart", JSON.stringify(cart)); updateCartBadge(); }

window.addToCart = (index) => {
    const p = products[index];
    if (!p) return;
    const item = cart.find(x => x.id_firebase === p.id_firebase);
    if (item) item.quantity = (item.quantity || 1) + 1;
    else cart.push({ ...p, quantity: 1 });
    saveCart();
    showToast("Adicionado! 💪", "success");
}

window.changeQty = (id, d) => {
    const item = cart.find(x => x.id_firebase === id);
    if (item) {
        if (item.quantity === 1 && d === -1) {
            showConfirmModal("Remover?", "Tirar do carrinho?", () => {
                cart = cart.filter(x => x.id_firebase !== id);
                saveCart(); renderCart(); showToast("Removido!", "error");
            });
        } else {
            item.quantity += d;
            saveCart(); renderCart();
        }
    }
}

window.removeFromCart = (id) => {
    showConfirmModal("Remover?", "Tirar do carrinho?", () => {
        cart = cart.filter(x => x.id_firebase !== id);
        saveCart(); renderCart(); showToast("Removido!", "error");
    });
}

function renderCart() {
    const grid = document.querySelector(".cart-grid");
    const totalEl = document.querySelector(".cart-total");
    if (!grid) return;
    grid.innerHTML = "";
    let total = 0;

    if(cart.length === 0) {
        grid.innerHTML = "<p style='color:white;text-align:center;padding:20px'>Carrinho vazio.</p>";
        if(totalEl) totalEl.innerHTML = "";
        return;
    }

    cart.forEach(item => {
        const qtd = item.quantity || 1;
        const sub = parseFloat(item.price) * qtd;
        total += sub;
        grid.innerHTML += `
            <div class="cart-item">
                <div style="display:flex;align-items:center;flex-grow:1">
                    <img src="${item.img}" style="width:60px;height:60px;object-fit:cover;border-radius:8px;margin-right:15px">
                    <div><h4 style="color:white;margin:0">${item.name}</h4><p style="color:#ccc;margin:0;font-size:0.9rem">Unit: R$ ${item.price}</p></div>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="changeQty('${item.id_firebase}', -1)">-</button>
                    <span class="qty-value">${qtd}</span>
                    <button class="qty-btn" onclick="changeQty('${item.id_firebase}', 1)">+</button>
                </div>
                <div style="text-align:right;margin-right:15px;min-width:80px"><strong style="color:var(--primary)">R$ ${sub.toFixed(2)}</strong></div>
                <button class="btn del" onclick="removeFromCart('${item.id_firebase}')" style="padding:5px 10px">X</button>
            </div>`;
    });
    if(totalEl) totalEl.innerHTML = `<h3>Total Final: R$ ${total.toFixed(2)}</h3>`;
}

// === FINALIZAR COMPRA (SIMPLES) ===
window.finalizarCompra = () => {
    if(cart.length === 0) {
        showToast("Seu carrinho está vazio!", "warning");
        return;
    }

    const btn = document.querySelector('.finalizar');
    if(btn) { btn.innerText = "Processando..."; btn.disabled = true; }

    setTimeout(() => {
        cart = [];
        saveCart();
        renderCart();
        updateCartBadge();
        showToast("Compra realizada com sucesso! 🎉", "success");
        if(btn) { btn.innerText = "COMPRA REALIZADA!"; }
    }, 1500);
};

// HELPERS
function showConfirmModal(t, m, cb) {
    const o=document.getElementById('custom-confirm-overlay'), ty=document.getElementById('confirm-title'), tm=document.getElementById('confirm-msg'), by=document.getElementById('confirm-yes'), bn=document.getElementById('confirm-no');
    ty.innerText=t; tm.innerText=m; o.style.display='flex';
    const ny=by.cloneNode(true), nn=bn.cloneNode(true); by.parentNode.replaceChild(ny,by); bn.parentNode.replaceChild(nn,bn);
    ny.addEventListener('click',()=>{o.style.display='none';cb();}); nn.addEventListener('click',()=>{o.style.display='none';});
}

function updateCartBadge() { const b=document.getElementById("cartCount")||document.getElementById("cart-count"); if(b) b.innerText=cart.reduce((a,c)=>a+(c.quantity||1),0); }
window.login = () => { if(document.getElementById("user").value==="admin" && document.getElementById("pass").value==="0402"){localStorage.setItem("admin","true");window.location.href="admin.html";}else{alert("Acesso Negado!");} };
window.logout = () => { localStorage.removeItem("admin"); window.location.href="login.html"; };
const fi=document.getElementById("fileInput"); if(fi){fi.addEventListener("change",function(e){const f=e.target.files[0];if(f&&f.size<1000000){const r=new FileReader();r.onloadend=function(){document.getElementById("previewContainer").innerHTML=`<img src="${r.result}">`;document.getElementById("imgFinal").value=r.result;document.getElementById("urlInput").value="";};r.readAsDataURL(f);}else if(f){alert("Imagem muito grande!");}});}
window.atualizarPreviewURL=()=>{const u=document.getElementById("urlInput").value;if(u){document.getElementById("previewContainer").innerHTML=`<img src="${u}">`;document.getElementById("imgFinal").value=u;document.getElementById("fileInput").value="";}};

// INICIALIZAÇÃO
document.addEventListener("DOMContentLoaded", () => {
    const mh=`<div id="custom-confirm-overlay"><div class="confirm-box"><h3 id="confirm-title"></h3><p id="confirm-msg"></p><div class="confirm-actions"><button id="confirm-no" class="confirm-btn no">Cancelar</button><button id="confirm-yes" class="confirm-btn yes">Sim</button></div></div></div>`;
    document.body.insertAdjacentHTML('beforeend',mh);
    loadProducts(); renderCart(); updateCartBadge();
});