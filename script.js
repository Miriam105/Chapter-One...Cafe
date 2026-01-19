// ==========================================
// 1. CONFIGURARE SUPABASE
// ==========================================
const supabaseUrl = 'https://ivhiwwshjuqwfuuuzbdi.supabase.co';
const supabaseKey = 'sb_publishable_uTBDM2jum3UsDDahYAKEjQ_2Es4Jnwb'; 

let clientSupabase;
if (window.supabase) {
    clientSupabase = window.supabase.createClient(supabaseUrl, supabaseKey);
} else {
    console.error("CRITIC: Librăria Supabase nu a fost încărcată! Verifică HTML-ul.");
}

// ==========================================
// 2. STATE (Memorie locală Coș & Favorite)
// ==========================================
let cart = JSON.parse(localStorage.getItem('myCart')) || [];
let favorites = JSON.parse(localStorage.getItem('myFav')) || [];

// ==========================================
// 3. INITIALIZARE (Se execută la încărcarea paginii)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Actualizăm interfața coșului și a favoritelor
    updateCartUI();
    updateFavUI();

    // --- AICI ERA PROBLEMA: TREBUIE SĂ APELĂM FUNCȚIA ---
    updateAuthMenu(); 
    // ----------------------------------------------------
    
    // 2. Ascultăm click-ul pe fundalul negru (Overlay)
    const overlay = document.getElementById('overlay');
    if(overlay) overlay.addEventListener('click', closeAllMenus);

    // 3. Dacă suntem pe pagina Librărie, încărcăm recomandările
    if(document.getElementById('books-container')) {
        schimbaRaft('recomandari');
    }

    // ============================================
    //  LOGICĂ LOGIN / REGISTER (Doar pe login.html)
    // ============================================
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
                // Login reușit -> Salvăm userul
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

            const { data, error } = await clientSupabase
                .from('utilizator')
                .insert([newUser]);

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
// 4. FUNCȚII UI & GESTIONARE USER
// ==========================================

function updateAuthMenu() {
    const authLi = document.getElementById('auth-li');
    if (!authLi) return; 

    const user = JSON.parse(localStorage.getItem('userLoggedIn'));

    if (user) {
        // Daca e logat -> Arata direct butonul de "Log out"
        authLi.innerHTML = `<a href="#" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Log out</a>`;
    } else {
        // Daca NU e logat -> Arata "Contul meu" (sa te duca la login)
        authLi.innerHTML = `<a href="login.html"><i class="fas fa-user"></i> Contul meu</a>`;
    }
}

function visitGuest() {
    localStorage.removeItem('userLoggedIn');
    window.location.href = 'index.html'; 
}

function verificaDacaPoateCumpara() {
    const user = localStorage.getItem('userLoggedIn');
    if (!user) {
        if(confirm("Trebuie să fii autentificat pentru a cumpăra. Mergi la login?")) {
            window.location.href = 'login.html';
        }
        return false;
    }
    return true;
}

function logout() {
    localStorage.removeItem('userLoggedIn');
    alert("Te-ai deconectat cu succes.");
    window.location.href = 'index.html';
}

// ... Restul funcțiilor UI (Sidebar, Cart, Filter, etc.) ...

function toggleSidebar() {
    closeAllMenus();
    const sb = document.getElementById('sidebarForest');
    if(sb) sb.classList.add('active');
    activateOverlay();
}

function toggleCart() {
    const sb = document.getElementById('cartSidebar');
    if(sb.classList.contains('active')) {
        closeAllMenus();
    } else {
        closeAllMenus();
        sb.classList.add('active');
        activateOverlay();
    }
}

function toggleFav() {
    const sb = document.getElementById('favSidebar');
    if(sb.classList.contains('active')) {
        closeAllMenus();
    } else {
        closeAllMenus();
        sb.classList.add('active');
        activateOverlay();
        updateFavUI();
    }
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

function activateOverlay() {
    const ov = document.getElementById('overlay');
    if(ov) ov.classList.add('active');
}

function closeAllMenus() {
    document.querySelectorAll('.sidebar-forest, .cart-sidebar, .overlay, .filter-modal-overlay').forEach(el => {
        if(el) el.classList.remove('active');
    });
}

function resetFiltre() {
    document.getElementById('priceRange').value = 150;
    document.getElementById('priceValue').innerText = "150 Lei";
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
}

// ==========================================
// 5. LOGICA CART & FAVORITE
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

function adaugaLaFavorite(id, titlu, pret, imagine) {
    if(!favorites.some(item => item.id === id)) {
        favorites.push({ id, titlu, pret, imagine });
        alert("Adăugat la Favorite! ❤️");
        updateFavUI();
    } else {
        alert("Ai deja această carte la favorite.");
    }
}

function scoateDinFavorite(index) {
    favorites.splice(index, 1);
    updateFavUI();
}

function updateCartUI() {
    localStorage.setItem('myCart', JSON.stringify(cart));
    
    const container = document.getElementById('cartItemsContainer');
    const badge = document.getElementById('cartCount');
    const subtotalEl = document.getElementById('cartTotal');
    const shippingEl = document.getElementById('shipping-cost');
    const discountRow = document.getElementById('discount-row');
    const discountEl = document.getElementById('discount-amount');
    const finalTotalEl = document.getElementById('final-total');
    
    if(badge) badge.innerText = cart.length;
    if(!container) return; 

    let subtotal = 0;
    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:20px; color:#aaa;">Coșul este gol.</p>';
        if(subtotalEl) subtotalEl.innerText = "0.00 Lei";
        if(finalTotalEl) finalTotalEl.innerText = "0.00 Lei";
        const checkoutBtn = document.querySelector('.checkout-btn');
        if(checkoutBtn) checkoutBtn.style.display = 'none';
        return;
    }

    const checkoutBtn = document.querySelector('.checkout-btn');
    if(checkoutBtn) {
        checkoutBtn.style.display = 'block';
        checkoutBtn.onclick = function() {
            if(verificaDacaPoateCumpara()) {
                alert("Comanda a fost plasată cu succes! (Simulare)");
                cart = [];
                updateCartUI();
            }
        };
    }

    cart.forEach((item, index) => {
        subtotal += parseFloat(item.pret);
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagine}" alt="book">
                <div class="cart-item-info">
                    <h4>${item.titlu}</h4>
                    <span class="cart-item-price">${item.pret} Lei</span>
                    <button class="action-btn-small" onclick="scoateDinCos(${index})" style="color:#c0392b;">
                        <i class="fas fa-trash"></i> Șterge
                    </button>
                </div>
            </div>`;
    });

    if(subtotalEl) {
        subtotalEl.innerText = subtotal.toFixed(2) + " Lei";
        const radioStore = document.getElementById('delivery-store');
        const isStorePickup = radioStore ? radioStore.checked : false;
        
        const shippingCost = 15;
        let finalPrice = subtotal;

        if (isStorePickup) {
            if(shippingEl) shippingEl.innerText = "0.00 Lei (Gratuit)";
            let discount = subtotal * 0.10;
            if(discountRow) discountRow.style.display = "flex";
            if(discountEl) discountEl.innerText = "-" + discount.toFixed(2) + " Lei";
            finalPrice = subtotal - discount;
        } else {
            if(shippingEl) shippingEl.innerText = shippingCost.toFixed(2) + " Lei";
            if(discountRow) discountRow.style.display = "none";
            finalPrice = subtotal + shippingCost;
        }
        if(finalTotalEl) finalTotalEl.innerText = finalPrice.toFixed(2) + " Lei";
    }
}

function updateFavUI() {
    localStorage.setItem('myFav', JSON.stringify(favorites));
    const container = document.getElementById('favItemsContainer');
    if(!container) return;

    container.innerHTML = '';
    if (favorites.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:20px; color:#aaa;">Nu ai favorite.</p>';
        return;
    }

    favorites.forEach((item, index) => {
        const titluSafe = item.titlu.replace(/'/g, "\\'");
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagine}" alt="book">
                <div class="cart-item-info">
                    <h4>${item.titlu}</h4>
                    <span class="cart-item-price">${item.pret} Lei</span>
                    <div style="display:flex; gap:10px; margin-top:5px;">
                        <button class="action-btn-small" onclick="adaugaInCos(${item.id}, '${titluSafe}', ${item.pret}, '${item.imagine}')" style="color:#4ade80;"><i class="fas fa-cart-plus"></i></button>
                        <button class="action-btn-small" onclick="scoateDinFavorite(${index})" style="color:#c0392b;"><i class="fas fa-times"></i></button>
                    </div>
                </div>
            </div>`;
    });
}

// ==========================================
// 6. FETCH & FILTER
// ==========================================

function schimbaRaft(filtru) {
    closeAllMenus();
    const titlu = document.getElementById('titlu-sectiune');
    const desc = document.getElementById('descriere-sectiune');
    
    if(titlu) {
        if(filtru === 'cele_mai_citite') { titlu.innerText = "Cele mai citite"; desc.innerText = "Top rating 5 stele"; }
        else if(filtru === 'oferte_sezon') { titlu.innerText = "Oferte"; desc.innerText = "Prețuri reduse"; }
        else if(filtru === 'Precomanda') { titlu.innerText = "Precomandă"; desc.innerText = "Apariții viitoare"; }
        else if(filtru === 'recomandari') { titlu.innerText = "Recomandările Librarului"; desc.innerText = "Selecții speciale."; }
        else if(filtru === 'noutati') { titlu.innerText = "Noutăți"; desc.innerText = "Ultimele intrări în stoc."; }
        else { titlu.innerText = filtru.charAt(0).toUpperCase() + filtru.slice(1); desc.innerText = "Categorie selectată"; }
    }
    
    incarcaCarti(filtru);
}

async function aplicaFiltreAvansate() {
    toggleFilterModal();
    const maxPrice = document.getElementById('priceRange').value;
    const checkedGenres = Array.from(document.querySelectorAll('.genre-check:checked')).map(cb => cb.value);
    const isRomanian = document.getElementById('checkRoman').checked;
    const isSale = document.getElementById('checkReducere').checked;
    const isPreorder = document.getElementById('checkPrecomanda').checked;

    const container = document.getElementById('books-container');
    container.innerHTML = '<p style="text-align:center; padding:40px; color:var(--gold-accent);"><i class="fas fa-spinner fa-spin"></i> Se aplică filtrele...</p>';
    document.getElementById('titlu-sectiune').innerText = "Rezultate Filtrare";

    let query = clientSupabase.from('Carte').select('*').lte('pret', maxPrice);

    if (checkedGenres.length > 0) {
        const orConditions = checkedGenres.map(g => `gen.ilike.%${g}%`).join(',');
        query = query.or(orConditions);
    }

    if (isRomanian) query = query.ilike('gen', '%roman%');
    if (isSale) query = query.not('pret_vechi', 'is', null);
    if (isPreorder) query = query.ilike('gen', '%Precomanda%');

    const { data, error } = await query;
    if (error) { 
        console.error(error);
        container.innerHTML = `<p style="text-align:center;">Eroare: ${error.message}</p>`;
        return; 
    }
    renderBooks(data, container);
}

async function incarcaCarti(filtru = 'recomandari') {
    const container = document.getElementById('books-container');
    if(!container) return;
    container.innerHTML = '<p style="text-align:center; padding:40px; color:var(--gold-accent);"><i class="fas fa-spinner fa-spin"></i> Se aduc cărțile...</p>';

    let query = clientSupabase.from('Carte').select('*');

    if (filtru === 'cele_mai_citite') query = query.gte('rating', 5);
    else if (filtru === 'oferte_sezon') query = query.not('pret_vechi', 'is', null);
    else if (filtru === 'noutati') query = query.order('id', { ascending: false }).limit(10);
    else if (filtru === 'Precomanda') query = query.ilike('gen', '%Precomanda%');
    else if (filtru === 'recomandari') query = query.gte('rating', 4).limit(10); 
    else if (filtru !== 'toate') query = query.ilike('gen', `%${filtru}%`);

    const { data, error } = await query;
    if(error) {
        console.error(error);
        container.innerHTML = `<p style="text-align:center;">Eroare conexiune: ${error.message}</p>`;
        return;
    }
    renderBooks(data, container);
}

async function cautaCarte(text) {
    const container = document.getElementById('books-container');
    if(text.length === 0) { schimbaRaft('recomandari'); return; }
    if(text.length < 2) return;

    container.innerHTML = '<p style="text-align:center; color:var(--gold-accent); padding:20px;">Caut...</p>';
    
    const { data, error } = await clientSupabase
        .from('Carte')
        .select('*')
        .or(`titlu.ilike.%${text}%,autor.ilike.%${text}%`);

    if (error) { console.error(error); return; }
    
    document.getElementById('titlu-sectiune').innerText = `Rezultate pentru: "${text}"`;
    renderBooks(data, container);
}

function renderBooks(lista, container) {
    container.innerHTML = '';
    
    if (!lista || lista.length === 0) {
        container.innerHTML = `
            <div class="no-books-msg">
                <i class="fas fa-book-open" style="font-size:3rem; margin-bottom:20px; color:#D4AF37;"></i>
                <p>Nu am găsit cărți.</p>
                <button onclick="schimbaRaft('toate')" class="btn btn-outline" style="margin-top:20px;">Vezi toate</button>
            </div>`;
        return;
    }

    lista.forEach(carte => {
        let pretHtml = `<span class="current-price">${carte.pret} Lei</span>`;
        let badgeHtml = '';

        if (carte.pret_vechi > carte.pret) {
            const red = Math.round(((carte.pret_vechi - carte.pret) / carte.pret_vechi) * 100);
            pretHtml = `<span class="old-price">${carte.pret_vechi} Lei</span> <span class="current-price">${carte.pret} Lei</span>`;
            badgeHtml = `<span class="badge sale">-${red}%</span>`;
        } else if (carte.gen && carte.gen.toLowerCase().includes('precomanda')) {
            badgeHtml = `<span class="badge" style="background:var(--gold-accent); color:black;">Precomandă</span>`;
        } else if (carte.rating >= 5) {
            badgeHtml = `<span class="badge hot">TOP</span>`;
        }

        const imgSafe = carte.imagine || 'https://via.placeholder.com/200x300?text=No+Cover';
        const titluSafe = carte.titlu.replace(/'/g, "\\'");

        container.innerHTML += `
            <div class="book-card">
                ${badgeHtml}
                <button class="fav-btn-card" onclick="adaugaLaFavorite(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')"><i class="far fa-heart"></i></button>
                <div class="book-img">
                    <a href="detalii-carte.html?id=${carte.id}"><img src="${imgSafe}" alt="Copertă ${carte.titlu}"></a>
                </div>
                <div class="book-info">
                    <h3><a href="detalii-carte.html?id=${carte.id}">${carte.titlu}</a></h3>
                    <p class="author">${carte.autor || 'Autor Necunoscut'}</p>
                    <div class="price-row">${pretHtml}</div>
                    <button class="add-to-cart-btn" onclick="adaugaInCos(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')">Adaugă în coș</button>
                </div>
            </div>`;
    });
}