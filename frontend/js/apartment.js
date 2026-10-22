(async () => {
    const root = document.getElementById('apartment_view');
    if (!root) return;

    const id = Number(location.pathname.split('/').filter(Boolean).pop());

    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;'
    })[c]);

    const money = n => n != null && n !== '' && Number.isFinite(Number(n))
        ? new Intl.NumberFormat('ru-RU').format(Number(n)) + ' ₽'
        : 'Цена не указана';

    async function load() {
        try {
            if (!Number.isSafeInteger(id) || id < 1) {
                throw Error('Некорректный ID объявления');
            }

            const res = await fetch(`/catalog/apartment/${id}/public`);

            if (!res.ok) {
                throw Error(res.status === 404
                    ? 'Объявление не найдено'
                    : 'Не удалось загрузить объявление');
            }

            const a = await res.json();
            const images = (a.images || []).filter(i => i?.img);
            let active = 0;

            const imageUrl = img =>
                `/uploadFiles/apartments/${encodeURIComponent(img)}`;

            root.innerHTML = `
                <section class="apartment-heading">
                    <div class="apartment-heading-main">
                        <h1 class="apartment-title">${esc(a.address || 'Квартира')}</h1>
                    </div>
                </section>

                <section class="apartment-layout">
                    <div class="gallery-column">
                        <div class="gallery-main" id="gallery_main">
                            ${images.length ? `
                                <img id="gallery_active" src="${imageUrl(images[0].img)}" alt="${esc(a.address || 'Квартира')}" >
                                ${images.length > 1 ? `
                                    <button class="gallery-arrow gallery-prev"
                                            type="button" aria-label="Предыдущее фото">‹</button>
                                    <button class="gallery-arrow gallery-next"
                                            type="button" aria-label="Следующее фото">›</button>
                                    <span class="gallery-counter" id="gallery_counter">
                                        1 / ${images.length}
                                    </span>
                                ` : ''}
                            ` : `
                                <div class="apartment-photo-empty">Нет фотографий</div>
                            `}
                        </div>

                        ${images.length > 1 ? `
                            <div class="gallery-thumbnails" id="gallery_thumbnails">
                                ${images.map((img, n) => `
                                    <button class="gallery-thumb ${n === 0 ? 'active' : ''}" type="button"
                                        data-index="${n}" aria-label="Фото ${n + 1}" aria-pressed="${n === 0}" >
                                        <img src="${imageUrl(img.img)}"
                                             alt="Фото ${n + 1}">
                                    </button>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>

                    <aside class="apartment-sidebar card">
                        <div class="price-label">Стоимость объекта</div>
                        <div class="apartment-price">${money(a.price)}</div>

                        <hr>

                        <h2 class="sidebar-title">Характеристики</h2>
                        <div class="sidebar-details">
                            <div class="sidebar-detail"><span>Комнаты</span><strong>${esc(a.count_rooms ?? '—')}</strong></div>
                            <div class="sidebar-detail"><span>Площадь</span><strong>${esc(a.square != null ? `${a.square} м²` : '—')}</strong></div>
                            <div class="sidebar-detail"><span>Этаж</span><strong>${esc(a.floor ?? '—')}</strong></div>
                            <div class="sidebar-detail"><span>Ремонт</span><strong>${esc(a.repair || '—')}</strong></div>
                        </div>

                        <div class="sidebar-description">
                            <h2 class="sidebar-title">Описание</h2>
                            <p class="apartment-description">
                                ${esc(a.description || 'Описание не добавлено.')}
                            </p>
                        </div>

                        <div class="apartment-actions">
                            <a class="apartment-contact-btn" href="/contacts">Связаться с нами</a>
                        </div>
                    </aside>
                </section>
            `;

            document.title = `${a.address || 'Квартира'} | VeyraMind`;

            const main = document.getElementById('gallery_main');
            const thumbs = document.getElementById('gallery_thumbnails');

            function showImage(index) {
                if (!images.length) return;

                active = (index + images.length) % images.length;

                const image = document.getElementById('gallery_active');
                if (image) {
                    image.src = imageUrl(images[active].img);
                    image.alt = `${a.address || 'Квартира'}, фото ${active + 1}`;ы
                }

                const counter = document.getElementById('gallery_counter');
                if (counter) counter.textContent = `${active + 1} / ${images.length}`;

                thumbs?.querySelectorAll('.gallery-thumb').forEach((thumb, n) => {
                    const selected = n === active;
                    thumb.classList.toggle('active', selected);
                    thumb.setAttribute('aria-pressed', String(selected));
                });

                thumbs?.querySelector('.gallery-thumb.active')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
            }

            thumbs?.addEventListener('click', e => {
                const thumb = e.target.closest('.gallery-thumb');
                if (thumb) showImage(Number(thumb.dataset.index));
            });

            main?.querySelector('.gallery-prev')
                ?.addEventListener('click', () => showImage(active - 1));

            main?.querySelector('.gallery-next')
                ?.addEventListener('click', () => showImage(active + 1));

            main?.addEventListener('keydown', e => {
                if (e.key === 'ArrowLeft') showImage(active - 1);
                if (e.key === 'ArrowRight') showImage(active + 1);
            });
        } catch (e) {
            console.error('Ошибка загрузки квартиры:', e);
            root.innerHTML = `
                <div class="apartment-error">
                    <h2>Не удалось загрузить объявление</h2>
                    <p>${esc(e.message)}</p>
                    <a href="/catalog">Вернуться в каталог</a>
                </div>
            `;
        }
    }
})();

const similar = document.getElementById("similar");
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

async function loadSimilar() {
    similar.innerHTML = '<div class="catalog-empty">Загрузка…</div>';
    try {
        const id = Number(location.pathname.split('/').filter(Boolean).pop());
        const res_1 = await fetch(`/catalog/apartment/${id}/public`);
        const a = await res_1.json();
        console.log(`/similar/${a.count_rooms}/${a.square}/${a.floor}/${a.repair}/${a.id}`)
        const res = await fetch(`/similar/${a.count_rooms}/${a.square}/${a.floor}/${a.repair}/${a.id}` );
        if (!res.ok) {
            console.error('Ошибка рекомендаций:', res.status);
        }
        const list = await res.json();
        if (!list.length) {
            similar.innerHTML = '<div class="catalog-empty">Ничего не найдено.</div>';
            return;
        }
        similar.innerHTML = list.map(ap => `
            <article class="catalog-card">
                <div class="catalog-card-image">
                    ${a.cover
                        ? `<img src="/uploadFiles/apartments/${encodeURIComponent(ap.cover)}" alt="${esc(ap.address)}" loading="lazy">`
                        : `<div class="catalog-card-noimg">Нет фото</div>`}
                </div>
                <div class="catalog-card-body">
                    <h3 class="catalog-card-title">${esc(ap.address)}</h3>
                    <p class="catalog-card-desc">
                        ${esc(ap.count_rooms)} комн. · ${esc(ap.square)} м² · ${esc(ap.floor)} этаж
                        ${ap.repair ? ' · ' + esc(ap.repair) : ''}
                    </p>
                    <div class="catalog-card-footer">
                        <div class="catalog-card-price">${money(ap.price)}</div>
                        <a class="btn btn-dark" href="/apartment/view/${ap.id}">Подробнее</a>
                    </div>
                </div>
            </article>
        `).join('');
    } catch (e) {
        similar.innerHTML = `<div class="catalog-empty text-danger">server ${esc(e.message)}</div>`;
    }
}

// loadRepairs();
// loadSimilar();