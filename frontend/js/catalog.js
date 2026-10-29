(() => {
    const grid = document.getElementById('catalog_grid');
    const form = document.getElementById('filters_form');
    const count = document.getElementById('catalog_count');
    const resetBtn = document.getElementById('reset_filters');

    const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

    async function loadRepairs() {
        try {
            const r = await fetch('/apartment/getRepair');
            const list = await r.json();
            const sel = document.getElementById('filter_repair');
            list.forEach(item => {
                const o = document.createElement('option');
                o.value = item.id;
                o.textContent = item.name;
                sel.appendChild(o);
            });
        } catch {}
    }

    function buildQuery() {
        const fd = new FormData(form);
        const p = new URLSearchParams();
        for (const [k, v] of fd.entries()) if (String(v).trim() !== '') p.set(k, v);
        return p.toString();
    }

    async function load() {
        grid.innerHTML = '<div class="catalog-empty">Загрузка…</div>';
        try {
            const res = await fetch('/apartment/getCatalog?' + buildQuery());
            if (!res.ok) {
                console.error('Ошибка каталога:', res.status);
                throw new Error(res.message || `Ошибка HTTP ${res.status}`);
            }
            const list = await res.json();
            count.textContent = `Найдено: ${list.length}`;
            if (!list.length) {
                grid.innerHTML = '<div class="catalog-empty">Ничего не найдено.</div>';
                return;
            }
            grid.innerHTML = list.map(a => `
                <article class="catalog-card">
                    <div class="catalog-card-image">
                        ${a.cover
                            ? `<img src="/uploadFiles/apartments/${encodeURIComponent(a.cover)}" alt="${esc(a.address)}" loading="lazy">`
                            : `<div class="catalog-card-noimg">Нет фото</div>`}
                    </div>
                    <div class="catalog-card-body">
                        <h3 class="catalog-card-title">${esc(a.address)}</h3>
                        <p class="catalog-card-desc">
                            ${esc(a.count_rooms)} комн. · ${esc(a.square)} м² · ${esc(a.floor)} этаж
                            ${a.repair ? ' · ' + esc(a.repair) : ''}
                        </p>
                        <div class="catalog-card-footer">
                            <div class="catalog-card-price">
                                ${money(a.price)}${a.isrent ? ' / мес.' : ''}
                            </div>
                            <a class="btn btn-dark" href="/apartment/view/${a.id}">Подробнее</a>
                        </div>
                    </div>
                </article>
            `).join('');
        } catch (e) {
            grid.innerHTML = `<div class="catalog-empty text-danger">${esc(e.message)}</div>`;
        }
    }

    form.addEventListener('submit', e => { e.preventDefault(); load(); });
    form.addEventListener('change', () => load());
    resetBtn.addEventListener('click', () => { form.reset(); load(); });

    loadRepairs();
    load();
})();