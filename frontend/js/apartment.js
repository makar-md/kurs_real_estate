(() => {
    const id = Number(window.location.pathname.split('/').pop());
    const root = document.getElementById('apartment_view');
    const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

    async function load() {
        try {
            const res = await fetch(`/apartment/${id}/public`);
            if (!res.ok) throw new Error('Объявление не найдено');
            const a = await res.json();
            root.innerHTML = `
                <h1 class="catalog-title">${esc(a.address)}</h1>
                <div class="apartment-meta">
                    ${esc(a.count_rooms)} комн. · ${esc(a.square)} м² · ${esc(a.floor)} этаж
                    ${a.repair ? ' · ' + esc(a.repair) : ''}
                </div>
                <div class="apartment-price">${money(a.price)}</div>
                ${a.description ? `<p class="apartment-desc">${esc(a.description)}</p>` : ''}
                <div class="apartment-gallery">
                    ${(a.images || []).map(i => `<img src="/uploadFiles/${esc(i.img)}" alt="" loading="lazy">`).join('')}
                </div>
            `;
        } catch (e) {
            root.innerHTML = `<div class="catalog-empty text-danger">${esc(e.message)}</div>`;
        }
    }
    load();
})();