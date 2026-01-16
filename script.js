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
    
    // 2. Ascultăm click-ul pe fundalul negru (Overlay) pentru a închide meniurile
    const overlay = document.getElementById('overlay');
    if(overlay) overlay.addEventListener('click', closeAllMenus);

    // 3. Dacă suntem pe pagina Librărie (există containerul de cărți), încărcăm recomandările
    if(document.getElementById('books-container')) {
        schimbaRaft('recomandari');
    }
});

// ==========================================
// 4. FUNCȚII UI (Sidebars & Modal)
// ==========================================

// Deschide Sidebar Categorii
function toggleSidebar() {
    closeAllMenus();
    const sb = document.getElementById('sidebarForest');
    if(sb) sb.classList.add('active');
    activateOverlay();
}

// Deschide Coș
function toggleCart() {
    const sb = document.getElementById('cartSidebar');
    // Dacă e deja deschis, îl închidem. Dacă nu, îl deschidem.
    if(sb.classList.contains('active')) {
        closeAllMenus();
    } else {
        closeAllMenus();
        sb.classList.add('active');
        activateOverlay();
    }
}

// Deschide Favorite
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

// Deschide/Închide Fereastra de Filtre (Pop-up)
function toggleFilterModal() {
    const modal = document.getElementById('filterModal');
    const overlay = document.getElementById('filter-modal-overlay'); // Dacă ai overlay separat sau folosești clasa pe modal
    
    if(modal.classList.contains('active')) {
        modal.classList.remove('active');
    } else {
        closeAllMenus(); // Închidem alte meniuri laterale
        modal.classList.add('active');
    }
}

// Funcție ajutătoare pentru Overlay
function activateOverlay() {
    const ov = document.getElementById('overlay');
    if(ov) ov.classList.add('active');
}

// Închide toate meniurile deschise
function closeAllMenus() {
    document.querySelectorAll('.sidebar-forest, .cart-sidebar, .overlay, .filter-modal-overlay').forEach(el => {
        if(el) el.classList.remove('active');
    });
}

// Resetare Filtre din Modal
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
    toggleCart(); // Deschide coșul să vadă utilizatorul că s-a adăugat
}

function scoateDinCos(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function adaugaLaFavorite(id, titlu, pret, imagine) {
    // Verificăm dacă există deja
    if(!favorites.some(item => item.id === id)) {
        favorites.push({ id, titlu, pret, imagine });
        alert("Cartea a fost adăugată la Favorite! ❤️");
        updateFavUI();
    } else {
        alert("Ai deja această carte la favorite.");
    }
}

function scoateDinFavorite(index) {
    favorites.splice(index, 1);
    updateFavUI();
}

// Actualizare UI Coș (Calculează totaluri și reduceri)
function updateCartUI() {
    // Salvăm în memoria browserului
    localStorage.setItem('myCart', JSON.stringify(cart));
    
    // Luăm elementele din HTML
    const container = document.getElementById('cartItemsContainer');
    const badge = document.getElementById('cartCount');
    const subtotalEl = document.getElementById('cartTotal');
    const shippingEl = document.getElementById('shipping-cost');
    const discountRow = document.getElementById('discount-row');
    const discountEl = document.getElementById('discount-amount');
    const finalTotalEl = document.getElementById('final-total');
    
    // Actualizăm numărul de pe iconiță
    if(badge) badge.innerText = cart.length;
    
    // Dacă nu suntem pe pagină cu coș, ieșim (evităm erori)
    if(!container) return; 

    let subtotal = 0;
    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:20px; color:#aaa;">Coșul este gol.</p>';
        if(subtotalEl) subtotalEl.innerText = "0.00 Lei";
        if(finalTotalEl) finalTotalEl.innerText = "0.00 Lei";
        return;
    }

    // Generăm HTML pentru fiecare produs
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

    // Calculăm Totalul Final în funcție de Livrare
    if(subtotalEl) {
        subtotalEl.innerText = subtotal.toFixed(2) + " Lei";
        
        // Verificăm ce buton radio e selectat (dacă există elementele)
        const radioStore = document.getElementById('delivery-store');
        const isStorePickup = radioStore ? radioStore.checked : false;
        
        const shippingCost = 15;
        let finalPrice = subtotal;

        if (isStorePickup) {
            // Ridicare din magazin -> Transport 0, Reducere 10%
            if(shippingEl) shippingEl.innerText = "0.00 Lei (Gratuit)";
            let discount = subtotal * 0.10;
            
            if(discountRow) discountRow.style.display = "flex";
            if(discountEl) discountEl.innerText = "-" + discount.toFixed(2) + " Lei";
            
            finalPrice = subtotal - discount;
        } else {
            // Livrare curier -> Transport 15, Fără reducere
            if(shippingEl) shippingEl.innerText = shippingCost.toFixed(2) + " Lei";
            if(discountRow) discountRow.style.display = "none";
            
            finalPrice = subtotal + shippingCost;
        }
        
        if(finalTotalEl) finalTotalEl.innerText = finalPrice.toFixed(2) + " Lei";
    }
}

// Actualizare UI Favorite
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
// 6. LOGICA FETCH & FILTER (SUPABASE)
// ==========================================

// A. Schimbare Categorie din Meniul Principal
function schimbaRaft(filtru) {
    closeAllMenus();
    const titlu = document.getElementById('titlu-sectiune');
    const desc = document.getElementById('descriere-sectiune');
    
    // Actualizăm Titlurile
    if(titlu) {
        if(filtru === 'cele_mai_citite') { titlu.innerText = "Cele mai citite"; desc.innerText = "Top rating 5 stele"; }
        else if(filtru === 'oferte_sezon') { titlu.innerText = "Oferte"; desc.innerText = "Prețuri reduse"; }
        else if(filtru === 'Precomanda') { titlu.innerText = "Precomandă"; desc.innerText = "Apariții viitoare"; }
        else if(filtru === 'recomandari') { titlu.innerText = "Recomandările Librarului"; desc.innerText = "Selecții speciale."; }
        else if(filtru === 'noutati') { titlu.innerText = "Noutăți"; desc.innerText = "Ultimele intrări în stoc."; }
        else { titlu.innerText = filtru.charAt(0).toUpperCase() + filtru.slice(1); desc.innerText = "Categorie selectată"; }
    }
    
    // Afișăm în bara de status
    const filterText = document.getElementById('activeFilterText');
    if(filterText) filterText.innerText = "Filtru activ: " + filtru;

    incarcaCarti(filtru);
}

// B. Filtrare Avansată (Din Modal - Slider, Checkbox-uri)
async function aplicaFiltreAvansate() {
    toggleFilterModal(); // Închidem fereastra
    
    // Luăm valorile din inputs
    const maxPrice = document.getElementById('priceRange').value;
    const checkedGenres = Array.from(document.querySelectorAll('.genre-check:checked')).map(cb => cb.value);
    const isRomanian = document.getElementById('checkRoman').checked;
    const isSale = document.getElementById('checkReducere').checked;
    const isPreorder = document.getElementById('checkPrecomanda').checked;

    // Loading UI
    const container = document.getElementById('books-container');
    container.innerHTML = '<p style="text-align:center; padding:40px; color:var(--gold-accent);"><i class="fas fa-spinner fa-spin"></i> Se aplică filtrele complexe...</p>';

    document.getElementById('titlu-sectiune').innerText = "Rezultate Filtrare";
    document.getElementById('descriere-sectiune').innerText = `Buget: ${maxPrice} Lei`;

    // 1. Construim Query-ul Supabase
    let query = clientSupabase.from('Carte').select('*').lte('pret', maxPrice);

    // 2. Filtrare Genuri (OR Logic: Fantasy SAU Romance)
    if (checkedGenres.length > 0) {
        // Creează string de tipul "gen.ilike.%Fantasy%,gen.ilike.%Romance%"
        const orConditions = checkedGenres.map(g => `gen.ilike.%${g}%`).join(',');
        query = query.or(orConditions);
    }

    // 3. Filtre Boolean (AND Logic)
    if (isRomanian) query = query.ilike('gen', '%roman%'); // Caută "roman" în gen (sau nationalitate dacă ai coloana)
    if (isSale) query = query.not('pret_vechi', 'is', null);
    if (isPreorder) query = query.ilike('gen', '%Precomanda%');

    // Executăm
    const { data, error } = await query;
    
    if (error) { 
        console.error(error);
        container.innerHTML = `<p style="text-align:center;">Eroare filtrare: ${error.message}</p>`;
        return; 
    }
    
    renderBooks(data, container);
}

// C. Fetch General (Logic pentru meniuri)
async function incarcaCarti(filtru = 'recomandari') {
    const container = document.getElementById('books-container');
    if(!container) return;
    container.innerHTML = '<p style="text-align:center; padding:40px; color:var(--gold-accent);"><i class="fas fa-spinner fa-spin"></i> Se aduc cărțile...</p>';

    let query = clientSupabase.from('Carte').select('*');

    // Aplicăm logica în funcție de butonul apăsat
    if (filtru === 'cele_mai_citite') query = query.gte('rating', 5);
    else if (filtru === 'oferte_sezon') query = query.not('pret_vechi', 'is', null);
    else if (filtru === 'noutati') query = query.order('id', { ascending: false }).limit(10);
    else if (filtru === 'Precomanda') query = query.ilike('gen', '%Precomanda%'); // ilike ignoră majusculele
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

// D. Căutare Live (Titlu SAU Autor)
async function cautaCarte(text) {
    const container = document.getElementById('books-container');
    
    // Dacă e gol, resetăm la recomandări
    if(text.length === 0) {
        schimbaRaft('recomandari');
        return;
    }
    
    // Căutăm doar dacă scrie măcar 2 litere
    if(text.length < 2) return;

    container.innerHTML = '<p style="text-align:center; color:var(--gold-accent); padding:20px;">Caut...</p>';
    
    // Caută în 'titlu' SAU 'autor' folosind sintaxa OR din Supabase
    const { data, error } = await clientSupabase
        .from('Carte')
        .select('*')
        .or(`titlu.ilike.%${text}%,autor.ilike.%${text}%`);

    if (error) { console.error(error); return; }
    
    document.getElementById('titlu-sectiune').innerText = `Rezultate pentru: "${text}"`;
    renderBooks(data, container);
}

// ==========================================
// 7. RENDER (Generare HTML)
// ==========================================

function renderBooks(lista, container) {
    container.innerHTML = '';
    
    if (!lista || lista.length === 0) {
        container.innerHTML = `
            <div class="no-books-msg">
                <i class="fas fa-book-open" style="font-size:3rem; margin-bottom:20px; color:#D4AF37;"></i>
                <p>Nu am găsit cărți pentru criteriile selectate.</p>
                <button onclick="schimbaRaft('toate')" class="btn btn-outline" style="margin-top:20px;">Vezi toate cărțile</button>
            </div>`;
        return;
    }

    lista.forEach(carte => {
        // Logică Preț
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

        // Siguranță date (dacă lipsesc imagini sau titluri)
        const imgSafe = carte.imagine || 'https://via.placeholder.com/200x300?text=No+Cover';
        const titluSafe = carte.titlu.replace(/'/g, "\\'"); // Escape la apostrof pentru JS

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