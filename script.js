// --- 1. CONFIGURARE SUPABASE ---
const supabaseUrl = 'https://ivhiwwshjuqwfuuuzbdi.supabase.co';
const supabaseKey = 'sb_publishable_uTBDM2jum3UsDDahYAKEjQ_2Es4Jnwb';

// Inițializare Client
let clientSupabase;
if (window.supabase) {
    clientSupabase = window.supabase.createClient(supabaseUrl, supabaseKey);
} else {
    console.error("Supabase Library not loaded!");
}

// --- 2. STATE (Coș & Favorite) ---
let cart = JSON.parse(localStorage.getItem('myCart')) || [];
let favorites = JSON.parse(localStorage.getItem('myFav')) || [];

// --- 3. FUNCȚII UI (Sidebars) ---

// Deschide Sidebar Categorii (Stânga)
function toggleSidebar() {
    closeAllMenus(); // Închide altele
    const sidebar = document.getElementById('sidebarForest');
    const overlay = document.getElementById('overlay');
    
    if (sidebar) sidebar.classList.add('active');
    if (overlay) overlay.classList.add('active');
}

// Deschide Coș (Dreapta)
function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    if (cartSidebar.classList.contains('active')) {
        closeAllMenus();
    } else {
        closeAllMenus();
        cartSidebar.classList.add('active');
        document.getElementById('overlay').classList.add('active');
    }
}

// Deschide Favorite (Dreapta)
function toggleFav() {
    const favSidebar = document.getElementById('favSidebar');
    if (favSidebar.classList.contains('active')) {
        closeAllMenus();
    } else {
        closeAllMenus();
        favSidebar.classList.add('active');
        document.getElementById('overlay').classList.add('active');
        updateFavUI(); 
    }
}

// Închide TOT
function closeAllMenus() {
    const sb = document.getElementById('sidebarForest');
    const c = document.getElementById('cartSidebar');
    const f = document.getElementById('favSidebar');
    const o = document.getElementById('overlay');

    if(sb) sb.classList.remove('active');
    if(c) c.classList.remove('active');
    if(f) f.classList.remove('active');
    if(o) o.classList.remove('active');
}

// Event Listener pentru click pe fundal (Overlay)
document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('overlay');
    if(overlay) {
        overlay.addEventListener('click', closeAllMenus);
    }
    // Inițializare UI
    updateCartUI();
    updateFavUI();
    
    // Dacă suntem pe pagina principală (avem container de cărți), încărcăm recomandările
    if(document.getElementById('books-container')) {
        schimbaRaft('recomandari');
    }
});

// --- 4. LOGICA CART & FAVORITE ---

// Adaugă în Coș
function adaugaInCos(id, titlu, pret, imagine) {
    cart.push({ id, titlu, pret, imagine });
    updateCartUI();
    toggleCart(); // Deschide coșul să vadă userul
}

// Șterge din Coș
function scoateDinCos(index) {
    cart.splice(index, 1);
    updateCartUI();
}

// Adaugă la Favorite
function adaugaLaFavorite(id, titlu, pret, imagine) {
    const exista = favorites.some(item => item.id === id);
    if (!exista) {
        favorites.push({ id, titlu, pret, imagine });
        alert("Adăugat la Favorite! ❤️");
        updateFavUI();
    } else {
        alert("Cartea este deja la favorite.");
    }
}

// Șterge din Favorite
function scoateDinFavorite(index) {
    favorites.splice(index, 1);
    updateFavUI();
}

// Actualizare UI Coș
function updateCartUI() {
    localStorage.setItem('myCart', JSON.stringify(cart));
    const container = document.getElementById('cartItemsContainer');
    const totalEl = document.getElementById('cartTotal');
    const badge = document.getElementById('cartCount');

    if(badge) badge.innerText = cart.length;

    let total = 0;
    if(container) container.innerHTML = '';

    if (!container) return; // Dacă nu suntem pe o pagină cu coș (ex: eroare)

    if (cart.length === 0) {
        container.innerHTML = '<p class="empty-msg" style="text-align:center; padding:20px; color:#aaa;">Coșul este gol.</p>';
        if(totalEl) totalEl.innerText = "0.00 Lei";
        return;
    }

    cart.forEach((item, index) => {
        total += parseFloat(item.pret);
        container.innerHTML += `
            <div class="cart-item">
                <img src="${item.imagine}" alt="book">
                <div class="cart-item-info">
                    <h4>${item.titlu}</h4>
                    <span class="cart-item-price">${item.pret} Lei</span>
                    <button class="action-btn-small" onclick="scoateDinCos(${index})" style="color:#c0392b; display:block;">
                        <i class="fas fa-trash"></i> Elimină
                    </button>
                </div>
            </div>
        `;
    });

    if(totalEl) totalEl.innerText = total.toFixed(2) + " Lei";
}

// Actualizare UI Favorite
function updateFavUI() {
    localStorage.setItem('myFav', JSON.stringify(favorites));
    const container = document.getElementById('favItemsContainer');
    if(!container) return;

    container.innerHTML = '';
    if (favorites.length === 0) {
        container.innerHTML = '<p class="empty-msg" style="text-align:center; padding:20px; color:#aaa;">Nu ai favorite.</p>';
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
                        <button class="action-btn-small" onclick="adaugaInCos(${item.id}, '${titluSafe}', ${item.pret}, '${item.imagine}')" style="color:#4ade80;">
                            <i class="fas fa-cart-plus"></i> Coș
                        </button>
                        <button class="action-btn-small" onclick="scoateDinFavorite(${index})" style="color:#c0392b;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
}

// --- 5. LOGICA CATALOG (Fetch & Filter) ---

// Schimbă Raftul (Butoane Meniu/Sidebar)
function schimbaRaft(filtru) {
    closeAllMenus(); // Închidem sidebarul de categorii
    
    const container = document.getElementById('books-container');
    const titlu = document.getElementById('titlu-sectiune');
    const desc = document.getElementById('descriere-sectiune');

    if(container) {
        container.innerHTML = '<p style="color:#D4AF37; text-align:center; width:100%; margin-top:40px;">Răsfoim rafturile... <i class="fas fa-spinner fa-spin"></i></p>';
    }

    // Setare Titluri
    if (titlu) {
        if (filtru === 'cele_mai_citite') { titlu.innerText = "Cele mai citite"; desc.innerText = "Cărți de 5 stele."; }
        else if (filtru === 'oferte_sezon') { titlu.innerText = "Oferte de Sezon"; desc.innerText = "Reduceri speciale."; }
        else if (filtru === 'noutati') { titlu.innerText = "Noutăți"; desc.innerText = "Ultimele intrări."; }
        else if (filtru === 'recomandari') { titlu.innerText = "Recomandările Librarului"; desc.innerText = "10 titluri alese special pentru tine."; }
        else if (filtru === 'toate') { titlu.innerText = "Toate Cărțile"; desc.innerText = "Catalog complet."; }
        else { titlu.innerText = filtru; desc.innerText = "Cărți din categoria " + filtru; }
    }

    incarcaCarti(filtru);
}

// Fetch din Supabase (MODIFICAT PENTRU 10 RANDOM)
async function incarcaCarti(filtru = 'recomandari') {
    const container = document.getElementById('books-container');
    if (!container || !clientSupabase) return;

    let query = clientSupabase.from('Carte').select('*');

    // FILTRE SPECIALE
    if (filtru === 'cele_mai_citite') {
        query = query.gte('rating', 5);
    } 
    else if (filtru === 'oferte_sezon') {
        query = query.not('pret_vechi', 'is', null);
    }
    else if (filtru === 'noutati') {
        query = query.order('id', { ascending: false }).limit(8);
    }
    else if (filtru === 'precomanda') {
        query = query.ilike('titlu', '%precomanda%');
    }
    else if (filtru === 'recomandari') {
        // Luăm cărțile bune (rating >= 4) pentru a alege din ele
        query = query.gte('rating', 4);
    }
    else if (filtru !== 'toate') {
        // Căutare Generic (Genuri)
        query = query.ilike('gen', `%${filtru}%`);
    }

    const { data: carti, error } = await query;

    if (error) {
        console.error(error);
        container.innerHTML = "<p style='color:white; text-align:center;'>Eroare conexiune.</p>";
        return;
    }

    // Procesare date (Sortare / Randomizare)
    let cartiFinale = carti;

    if (filtru === 'oferte_sezon') {
        // Sortare după mărimea reducerii
        cartiFinale.sort((a, b) => {
            const rA = (a.pret_vechi - a.pret) / a.pret_vechi;
            const rB = (b.pret_vechi - b.pret) / b.pret_vechi;
            return rB - rA;
        });
    } 
    else if (filtru === 'recomandari') {
        // 1. Amestecăm lista (Random)
        cartiFinale.sort(() => Math.random() - 0.5);
        // 2. Păstrăm doar primele 10
        cartiFinale = cartiFinale.slice(0, 10);
    }

    renderBooks(cartiFinale, container);
}

// Căutare Live
async function cautaCarte(text) {
    if(text.length < 3) return;
    const container = document.getElementById('books-container');
    container.innerHTML = '<p style="color:white; text-align:center;">Căutare...</p>';
    
    const { data: results } = await clientSupabase
        .from('Carte') // Atentie la C mare
        .select('*')
        .ilike('titlu', `%${text}%`);
        
    renderBooks(results, container);
    document.getElementById('titlu-sectiune').innerText = `Rezultate: "${text}"`;
}

// Render HTML
function renderBooks(lista, container) {
    container.innerHTML = '';
    if (!lista || lista.length === 0) {
        container.innerHTML = "<p style='color:#ccc; width:100%; text-align:center; padding:20px;'>Nu s-au găsit cărți.</p>";
        return;
    }

    lista.forEach(carte => {
        let pretHtml = `<span class="current-price">${carte.pret} Lei</span>`;
        let badgeHtml = '';

        if (carte.pret_vechi && carte.pret_vechi > carte.pret) {
            const red = Math.round(((carte.pret_vechi - carte.pret) / carte.pret_vechi) * 100);
            pretHtml = `<span class="old-price">${carte.pret_vechi} Lei</span> <span class="current-price">${carte.pret} Lei</span>`;
            badgeHtml = `<span class="badge sale">-${red}%</span>`;
        } else if (carte.rating >= 5) {
            badgeHtml = `<span class="badge hot">TOP</span>`;
        }

        // Stele
        let stars = '';
        const r = carte.rating || 0;
        if(r >= 4) stars = `<div style="color:#D4AF37; font-size:0.8rem; margin-bottom:5px;"><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i></div>`;

        const titluSafe = carte.titlu.replace(/'/g, "\\'");
        const imgSafe = carte.imagine || 'https://via.placeholder.com/200x300';

        container.innerHTML += `
            <div class="book-card">
                ${badgeHtml}
                <button class="fav-btn-card" onclick="adaugaLaFavorite(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')">
                    <i class="far fa-heart"></i>
                </button>
                <div class="book-img">
                    <a href="detalii-carte.html?id=${carte.id}">
                        <img src="${imgSafe}" alt="${carte.titlu}">
                    </a>
                </div>
                <div class="book-info">
                    ${stars}
                    <h3><a href="detalii-carte.html?id=${carte.id}">${carte.titlu}</a></h3>
                    <p class="author">${carte.autor}</p>
                    <div class="price-row">${pretHtml}</div>
                    <button class="add-to-cart-btn" onclick="adaugaInCos(${carte.id}, '${titluSafe}', ${carte.pret}, '${imgSafe}')">
                        Adaugă în coș
                    </button>
                </div>
            </div>
        `;
    });
}