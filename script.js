// ==========================================
// 1. CONFIGURARE SUPABASE
// ==========================================
const supabaseUrl = 'https://ivhiwwshjuqwfuuuzbdi.supabase.co';
const supabaseKey = 'sb_publishable_uTBDM2jum3UsDDahYAKEjQ_2Es4Jnwb'; 

let clientSupabase;
if (window.supabase) {
    clientSupabase = window.supabase.createClient(supabaseUrl, supabaseKey);
} else {
    console.error("CRITIC: Librăria Supabase nu a fost încărcată!");
}

// ==========================================
// 2. STATE (Memorie locală)
// ==========================================
let cart = JSON.parse(localStorage.getItem('myCart')) || [];
let favorites = JSON.parse(localStorage.getItem('myFav')) || [];

// ==========================================
// 3. INITIALIZARE (La încărcarea paginii)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    updateCartUI();
    updateFavUI();
    updateAuthMenu(); 

    const overlay = document.getElementById('overlay');
    if(overlay) overlay.addEventListener('click', closeAllMenus);

    if(document.getElementById('books-container')) {
        schimbaRaft('recomandari');
    }

    // --- LOGICA LOGIN / REGISTER ---
    if (document.getElementById('loginForm')) {
        // LOGIN
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const pass = document.getElementById('loginPass').value;
            const msg = document.getElementById('errorMsg');

            msg.innerText = "Se verifică...";

            const { data, error } = await clientSupabase
                .from('utilizator')
                .select('*')
                .eq('email', email)
                .eq('parola', pass)
                .single();

            if (error || !data) {
                msg.innerText = "Email sau parolă incorecte!";
            } else {
                localStorage.setItem('userLoggedIn', JSON.stringify(data));
                window.location.href = 'index.html'; 
            }
        });

        // REGISTER
        document.getElementById('registerForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const newUser = {
                nume: document.getElementById('regNume').value,
                prenume: document.getElementById('regPrenume').value,
                nrtel: document.getElementById('regTel').value,
                email: document.getElementById('regEmail').value,
                parola: document.getElementById('regPass').value
            };

            const { error } = await clientSupabase.from('utilizator').insert([newUser]);

            if (error) {
                document.getElementById('errorMsg').innerText = "Eroare: " + error.message;
            } else {
                alert("Cont creat! Te rog autentifică-te.");
                switchTab('login');
            }
        });
    }
});

// ==========================================
// 4. MENIURI & USER (AUTH)
// ==========================================

function updateAuthMenu() {
    const authLi = document.getElementById('auth-li');
    if (!authLi) return; 

    const user = JSON.parse(localStorage.getItem('userLoggedIn'));

    if (user) {
        authLi.innerHTML = `<a href="#" onclick="logout()" style="color:var(--accent);"><i class="fas fa-sign-out-alt"></i> Log out</a>`;
    } else {
        authLi.innerHTML = `<a href="login.html"><i class="fas fa-user"></i> Contul meu</a>`;
    }
}

function logout() {
    localStorage.removeItem('userLoggedIn');
    alert("Te-ai deconectat.");
    window.location.href = 'index.html';
}

function visitGuest() {
    localStorage.removeItem('userLoggedIn');
    window.location.href = 'index.html';
}

// ==========================================
// 5. LOGICA COMENZI (TABELA 'Comenzi')
// ==========================================

async function finalizeazaComanda() {
    const user = JSON.parse(localStorage.getItem('userLoggedIn'));
    
    if (!user) {
        if(confirm("Trebuie să fii autentificat pentru a plasa comanda. Mergi la login?")) {
            window.location.href = 'login.html';
        }
        return;
    }

    if (cart.length === 0) {
        alert("Coșul este gol!");
        return;
    }

    let total = cart.reduce((acc, item) => acc + parseFloat(item.pret), 0);
    const radioStore = document.getElementById('delivery-store');
    
    // Status inițial
    let statusInitial = 'În procesare';
    if (radioStore && radioStore.checked) {
        statusInitial = 'Ridicare - Se pregătește';
    } else {
        total += 15; 
    }

    const listaProduse = cart.map(item => item.titlu).join(", ");

    const { error } = await clientSupabase.from('Comenzi').insert([{
        email: user.email,
        produse: listaProduse,
        total: total,
        status: statusInitial
    }]);

    if (error) {
        alert("Eroare la salvare: " + error.message);
    } else {
        // Deschide fereastra modală de succes
        afiseazaModal('modal-success-order');
        
        cart = []; 
        updateCartUI(); 
        toggleCart(); // Închide coșul
        
        const comenziDiv = document.getElementById('comenzi-container');
        if(comenziDiv && comenziDiv.style.display === 'block') {
            veziComenzileMele();
        }
    }
}

async function veziComenzileMele() {
    const user = JSON.parse(localStorage.getItem('userLoggedIn'));
    if (!user) {
        alert("Trebuie să fii logat pentru a vedea comenzile.");
        return;
    }

    const mainLayout = document.querySelector('.main-layout');
    const comenziContainer = document.getElementById('comenzi-container');
    
    if(mainLayout) mainLayout.style.display = 'none';
    if(comenziContainer) comenziContainer.style.display = 'block';

    const listDiv = document.getElementById('lista-comenzi');
    listDiv.innerHTML = '<p style="text-align:center;">Se încarcă istoricul...</p>';

    const { data, error } = await clientSupabase
        .from('Comenzi')
        .select('*')
        .eq('email', user.email)
        .order('id', { ascending: false });

    if (error) {
        console.error(error);
        listDiv.innerHTML = `<p style="text-align:center; color:red;">Eroare: ${error.message}</p>`;
        return;
    }

    if (!data || data.length === 0) {
        listDiv.innerHTML = '<p style="text-align:center;">Nu ai plasat nicio comandă încă.</p>';
        return;
    }

    listDiv.innerHTML = '';
    const acum = new Date();

    data.forEach(comanda => {
        let textStatus = comanda.status;
        let culoare = '#D4AF37'; // Auriu

        if (comanda.created_at) {
            const dataComanda = new Date(comanda.created_at);
            const oreTrecute = (acum - dataComanda) / (1000 * 60 * 60);

            if (oreTrecute > 24) {
                if (textStatus === 'În procesare') {
                    textStatus = 'La depozit - Livrare în max 5 zile';
                    culoare = 'orange';
                }
                else if (textStatus === 'Ridicare - Se pregătește') {
                    textStatus = 'Gata de ridicare - Te așteptăm la Cafea!';
                    culoare = '#3b82f6';
                }
            }
        }

        if(comanda.status === 'Livrat') {
            textStatus = 'Livrat';
            culoare = '#4ade80'; 
        }

        listDiv.innerHTML += `
            <div style="background:var(--bg-panel); border:1px solid var(--wood); padding:20px; margin-bottom:15px; border-radius:8px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <h3 style="color:var(--accent); font-size:1.1rem;">Comanda #${comanda.id}</h3>
                    <span style="background:${culoare}; color:#000; padding:4px 8px; border-radius:4px; font-weight:bold; font-size:0.8rem;">
                        ${textStatus}
                    </span>
                </div>
                <p style="color:#ccc; margin-bottom:5px;"><strong>Cărți:</strong> ${comanda.produse}</p>
                <p style="color:#ccc; margin-bottom:5px;"><strong>Total:</strong> ${comanda.total} RON</p>
            </div>
        `;
    });
}

function ascundeComenzi() {
    document.getElementById('comenzi-container').style.display = 'none';
    document.querySelector('.main-layout').style.display = 'block';
}

// ==========================================
// 6. UI: MODALE & MENIURI
// ==========================================

function afiseazaModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.add('active');
    }
}

function inchideModal(modalId) {
    const modal = document.getElementById(modalId);
    if(modal) {
        modal.classList.remove('active');
    }
}

function toggleSidebar() {
    const comenziDiv = document.getElementById('comenzi-container');
    if (comenziDiv && comenziDiv.style.display === 'block') {
        ascundeComenzi(); 
    }

    const sb = document.getElementById('sidebarForest');
    const overlay = document.getElementById('overlay');

    if (sb.classList.contains('active')) {
        sb.classList.remove('active');
        overlay.classList.remove('active');
    } else {
        closeAllMenus();
        sb.classList.add('active');
        overlay.classList.add('active');
    }
}

function toggleCart() {
    const sb = document.getElementById('cartSidebar');
    const overlay = document.getElementById('overlay');
    
    if (sb.classList.contains('active')) {
        sb.classList.remove('active');
        overlay.classList.remove('active');
    } else {
        closeAllMenus();
        sb.classList.add('active');
        overlay.classList.add('active');
    }
}

function toggleFav() {
    const sb = document.getElementById('favSidebar');
    const overlay = document.getElementById('overlay');

    if (sb.classList.contains('active')) {
        sb.classList.remove('active');
        overlay.classList.remove('active');
    } else {
        closeAllMenus();
        sb.classList.add('active');
        overlay.classList.add('active');
        updateFavUI();
    }
}

function closeAllMenus() {
    document.querySelectorAll('.sidebar-forest, .cart-sidebar, .overlay, .filter-modal-overlay').forEach(el => {
        el.classList.remove('active');
    });
}

function toggleFilterModal() {
    const modal = document.getElementById('filterModal');
    if(modal.classList.contains('active')) {
        modal.classList.remove('active');
    } else {
        closeAllMenus();
        modal.classList.add('active');
    }
}

// ==========================================
// 7. FUNCȚII COȘ & FAVORITE
// ==========================================

function adaugaInCos(id, titlu, pret, imagine) {
    cart.push({ id, titlu, pret, imagine });
    updateCartUI();
    toggleCart(); 
}

function scoateDinCos(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function updateCartUI() {
    localStorage.setItem('myCart', JSON.stringify(cart));
    
    const container = document.getElementById('cartItemsContainer');
    const badge = document.getElementById('cartCount');
    const subtotalEl = document.getElementById('cartTotal');
    const finalTotalEl = document.getElementById('final-total');
    
    if(badge) badge.innerText = cart.length;
    if(!container) return;

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align:center;">Coșul este gol.</p>';
        if(subtotalEl) subtotalEl.innerText = "0.00 Lei";
        if(finalTotalEl) finalTotalEl.innerText = "0.00 Lei";
        
        const btn = document.querySelector('.checkout-btn');
        if(btn) btn.style.display = 'none';
        return;
    }

    const btn = document.querySelector('.checkout-btn');
    if(btn) {
        btn.style.display = 'block';
        btn.onclick = finalizeazaComanda;
    }

    let subtotal = 0;
    container.innerHTML = '';
    cart.forEach((item, index) => {
        subtotal += parseFloat(item.pret);
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagine}" alt="book">
                <div class="cart-item-info">
                    <h4>${item.titlu}</h4>
                    <span>${item.pret} Lei</span>
                    <button class="action-btn-small" onclick="scoateDinCos(${index})">Șterge</button>
                </div>
            </div>`;
    });

    if(subtotalEl) {
        subtotalEl.innerText = subtotal.toFixed(2) + " Lei";
        const radioStore = document.getElementById('delivery-store');
        let transport = 15;
        if(radioStore && radioStore.checked) transport = 0;
        
        const total = subtotal + transport;
        if(finalTotalEl) finalTotalEl.innerText = total.toFixed(2) + " Lei";
    }
}

function adaugaLaFavorite(id, titlu, pret, imagine) {
    if(!favorites.some(x=>x.id===id)) { 
        favorites.push({id, titlu, pret, imagine}); 
        afiseazaModal('modal-success-fav');
    } else { 
        alert("Ai deja această carte la favorite."); 
    }
}

function scoateDinFavorite(index) { favorites.splice(index, 1); updateFavUI(); }

function updateFavUI() {
    localStorage.setItem('myFav', JSON.stringify(favorites));
    const container = document.getElementById('favItemsContainer');
    if(!container) return;
    container.innerHTML = '';
    favorites.forEach((item, index) => {
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagine}">
                <div class="cart-item-info">
                    <h4>${item.titlu}</h4>
                    <span>${item.pret} Lei</span>
                    <button class="action-btn-small" onclick="scoateDinFavorite(${index})">Șterge</button>
                </div>
            </div>`;
    });
}

function resetFiltre() { document.getElementById('priceRange').value = 150; document.getElementById('priceValue').innerText = "150 Lei"; }

// ==========================================
// 8. FETCH & RENDER (CĂRȚI) - INIMIOARA E AICI!
// ==========================================

function schimbaRaft(filtru) { 
    closeAllMenus();
    const titlu = document.getElementById('titlu-sectiune');
    const desc = document.getElementById('descriere-sectiune');
    
    const comenziContainer = document.getElementById('comenzi-container');
    const mainLayout = document.querySelector('.main-layout');
    if(comenziContainer) comenziContainer.style.display = 'none';
    if(mainLayout) mainLayout.style.display = 'block';

    if(titlu) {
        if(filtru === 'cele_mai_citite') { titlu.innerText = "Cele mai citite"; desc.innerText = "Top rating 5 stele"; }
        else if(filtru === 'oferte_sezon') { titlu.innerText = "Oferte"; desc.innerText = "Prețuri reduse"; }
        else if(filtru === 'noutati') { titlu.innerText = "Noutăți"; desc.innerText = "Ultimele intrări în stoc."; }
        else if(filtru === 'Precomanda') { titlu.innerText = "Precomandă"; desc.innerText = "Apariții viitoare"; }
        else if(filtru === 'recomandari') { titlu.innerText = "Recomandările Librarului"; desc.innerText = "Selecții speciale."; }
        else { titlu.innerText = filtru.charAt(0).toUpperCase() + filtru.slice(1); desc.innerText = "Categorie selectată"; }
    }
    
    incarcaCarti(filtru);
}

async function aplicaFiltreAvansate() {
    toggleFilterModal();
    const maxPrice = document.getElementById('priceRange').value;
    const container = document.getElementById('books-container');
    container.innerHTML = '<p style="text-align:center;">Se filtrează...</p>';
    
    let query = clientSupabase.from('Carte').select('*').lte('pret', maxPrice);
    const { data } = await query;
    renderBooks(data, container);
}

async function incarcaCarti(filtru) {
    const container = document.getElementById('books-container');
    if(!container) return;
    container.innerHTML = '<p style="text-align:center;">Se încarcă...</p>';
    
    let query = clientSupabase.from('Carte').select('*');
    if(filtru === 'recomandari') query = query.gte('rating', 4).limit(10);
    else if(filtru === 'cele_mai_citite') query = query.gte('rating', 5);
    else if(filtru === 'oferte_sezon') query = query.not('pret_vechi', 'is', null);
    else if(filtru === 'noutati') query = query.order('id', {ascending:false}).limit(10);
    else if(filtru === 'Precomanda') query = query.ilike('gen', '%Precomanda%');
    else if(filtru !== 'toate') query = query.ilike('gen', `%${filtru}%`);

    const { data, error } = await query;
    if(error) { container.innerHTML = 'Eroare conexiune'; return; }
    renderBooks(data, container);
}

async function cautaCarte(text) {
    const container = document.getElementById('books-container');
    if(text.length < 2) return;
    const { data } = await clientSupabase.from('Carte').select('*').or(`titlu.ilike.%${text}%,autor.ilike.%${text}%`);
    renderBooks(data, container);
}

function renderBooks(lista, container) {
    container.innerHTML = '';
    if(!lista || lista.length === 0) { container.innerHTML = '<p>Nu am găsit cărți.</p>'; return; }
    lista.forEach(carte => {
        const imgSafe = carte.imagine || 'https://via.placeholder.com/200';
        const titluSafe = carte.titlu.replace(/'/g, "\\'");
        
        let pretHtml = `<span class="current-price">${carte.pret} Lei</span>`;
        if (carte.pret_vechi > carte.pret) {
            pretHtml = `<span class="old-price" style="text-decoration:line-through; color:#888; font-size:0.9em;">${carte.pret_vechi} Lei</span> <span class="current-price">${carte.pret} Lei</span>`;
        }

        container.innerHTML += `
            <div class="book-card">
                <button class="fav-btn-card" onclick="adaugaLaFavorite(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')">
                    <i class="far fa-heart"></i>
                </button>
                
                <div class="book-img"><a href="detalii-carte.html?id=${carte.id}"><img src="${imgSafe}"></a></div>
                <div class="book-info">
                    <h3>${carte.titlu}</h3>
                    <p class="author">${carte.autor}</p>
                    <div class="price-row">${pretHtml}</div>
                    <button class="add-to-cart-btn" onclick="adaugaInCos(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')">Adaugă</button>
                </div>
            </div>`;
    });
}