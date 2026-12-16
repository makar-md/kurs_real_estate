// отвечает за страницу объявления: загрузка квартиры, галерея фото и блок похожих объявлений
let a; // данные текущего объявления (нужны и в блоке похожих)

(async () => {
    const root = document.getElementById('apartment_view'); // контейнер страницы объявления
    if (!root) return;

    // берём id объявления из адреса страницы
    const id = Number(location.pathname.split('/').filter(Boolean).pop());

    // экранируем спецсимволы для безопасной вставки в HTML
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;'
    })[c]);

    // форматируем цену в рублях
    const money = n => n != null && n !== '' && Number.isFinite(Number(n))
        ? new Intl.NumberFormat('ru-RU').format(Number(n)) + ' ₽'
        : 'Цена не указана';

    // загружаем и отрисовываем объявление
    async function load() {
        try {
            // проверяем корректность id
            if (!Number.isSafeInteger(id) || id < 1) {
                throw Error('Некорректный ID объявления');
            }

            // запрашиваем объявление с сервера
            const res = await fetch(`/catalog/apartment/${id}/public`);

            // если запрос неудачный пробрасываем понятную ошибку
            if (!res.ok) {
                throw Error(res.status === 404
                    ? 'Объявление не найдено'
                    : 'Не удалось загрузить объявление');
            }

            a = await res.json();
            const images = (a.images || []).filter(i => i?.img); // только картинки с файлом
            let active = 0; // индекс текущего фото в галерее

            // строим путь к изображению объявления
            const imageUrl = img =>
                `/uploadFiles/apartments/${encodeURIComponent(img)}`;

            // рисуем страницу объявления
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
                        <div class="sidebar-price-block">
                            <div class="apartment-price">${money(a.price)}</div>
                        </div>
                        <div class="sidebar-section">
                            <div class="sidebar-features">
                                <div class="sidebar-feature">
                                    <div class="feature-icon">
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <rect x="3" y="5" width="18" height="14" rx="2"/>
                                            <path d="M3 12h18M8 12v7M16 12v7"/>
                                        </svg>
                                    </div>

                                    <div class="feature-info">
                                        <span>Количество комнат</span>
                                        <strong>${esc(a.count_rooms ?? '—')}</strong>
                                    </div>
                                </div>

                                <div class="sidebar-feature">
                                    <div class="feature-icon">
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <rect x="4" y="4" width="16" height="16" rx="2"/>
                                            <path d="M9 4v5H4M15 20v-5h5M9 9l-5-5M15 15l5 5"/>
                                        </svg>
                                    </div>
                                    <div class="feature-info">
                                        <span>Общая площадь</span>
                                        <strong>${esc(a.square != null ? `${a.square} м²` : '—')}</strong>
                                    </div>
                                </div>

                                <div class="sidebar-feature">
                                    <div class="feature-icon">
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M4 21V4h16v17M4 9h16M4 15h16"/>
                                            <path d="M8 6h.01M12 6h.01M16 6h.01"/>
                                        </svg>
                                    </div>
                                    <div class="feature-info">
                                        <span>Этаж</span>
                                        <strong>${esc(a.floor ?? '—')}</strong>
                                    </div>
                                </div>

                                <div class="sidebar-feature">
                                    <div class="feature-icon">
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M4 20V5h16v15M4 10h16"/>
                                            <path d="M8 5v5M16 5v5M8 15h3M8 18h3"/>
                                        </svg>
                                    </div>

                                    <div class="feature-info">
                                        <span>Состояние</span>
                                        <strong>${esc(a.repair || 'Не указано')}</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="sidebar-description">
                            <div class="sidebar-section-heading">
                                <h2 class="sidebar-title">Об объекте</h2>
                                <span class="sidebar-section-icon">
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M7 3h10l4 4v14H3V3h4z"/>
                                        <path d="M7 3v5h10V3M7 13h10M7 17h7"/>
                                    </svg>
                                </span>
                            </div>
                            <p class="apartment-description">
                                ${esc(a.description || 'Описание объекта пока не добавлено.')}
                            </p>
                        </div>
                        <div class="apartment-actions">
                            <button class="apartment-contact-btn text-xl-center"  data-bs-toggle="modal" data-bs-target="#contactModal">
                                Связаться с нами
                            </button>
                        </div>
                    </aside>
                </section>
            `;

            document.title = `${a.address || 'Квартира'} | VeyraMind`; // меняем заголовок вкладки

            const main = document.getElementById('gallery_main');        // главное фото галереи
            const thumbs = document.getElementById('gallery_thumbnails'); // миниатюры галереи

            // показываем фото с нужным индексом
            function showImage(index) {
                if (!images.length) return;

                active = (index + images.length) % images.length; // зацикливаем индекс

                const image = document.getElementById('gallery_active');
                if (image) {
                    image.src = imageUrl(images[active].img);
                    image.alt = `${a.address || 'Квартира'}, фото ${active + 1}`;
                }

                // обновляем счётчик
                const counter = document.getElementById('gallery_counter');
                if (counter) counter.textContent = `${active + 1} / ${images.length}`;

                // подсвечиваем активную миниатюру
                thumbs?.querySelectorAll('.gallery-thumb').forEach((thumb, n) => {
                    const selected = n === active;
                    thumb.classList.toggle('active', selected);
                    thumb.setAttribute('aria-pressed', String(selected));
                });

                // прокручиваем к активной миниатюре
                thumbs?.querySelector('.gallery-thumb.active')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
            }

            // переключение фото по клику на миниатюру
            thumbs?.addEventListener('click', e => {
                const thumb = e.target.closest('.gallery-thumb');
                if (thumb) showImage(Number(thumb.dataset.index));
            });

            // листаем назад по стрелке
            main?.querySelector('.gallery-prev')
                ?.addEventListener('click', () => showImage(active - 1));

            // и вперёд по стрелке
            main?.querySelector('.gallery-next')
                ?.addEventListener('click', () => showImage(active + 1));

            // листаем фото стрелками клавиатуры
            main?.addEventListener('keydown', e => {
                if (e.key === 'ArrowLeft') showImage(active - 1);
                if (e.key === 'ArrowRight') showImage(active + 1);
            });

            loadRepairs(); // загружаем фильтр ремонта
            loadSimilar(); // и похожие объявления
        } catch (e) {
            // при ошибке показываем сообщение вместо страницы объявления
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

    load();
})();

const similar = document.getElementById('similar'); // блок похожих объявлений
// экранируем спецсимволы для безопасной вставки в HTML
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// форматируем цену в рублях
const money = n => n != null && n !== '' && Number.isFinite(Number(n))
    ? new Intl.NumberFormat('ru-RU').format(Number(n)) + ' ₽'
    : 'Цена не указана';

// загружаем список вариантов ремонта
async function loadRepairs() {
    try {
        const r = await fetch('/apartment/getRepair');
        if (!r.ok) return;
        const list = await r.json();
        const sel = document.getElementById('filter_repair');
        if (!sel) return;
        list.forEach(item => {
            const o = document.createElement('option');
            o.value = item.id;
            o.textContent = item.name;
            sel.appendChild(o);
        });
    } catch {} // при ошибке просто ничего не делаем
}

// загружаем и отрисовываем похожие объявления
async function loadSimilar() {
    if (!similar || !a) return;
    similar.innerHTML = '<div class="catalog-empty">Загрузка…</div>'; // показываем загрузку
    try {
        // запрашиваем похожие квартиры по параметрам текущей
        const res = await fetch(`/similar/${a.count_rooms}/${a.square}/${a.floor}/${encodeURIComponent(a.repair ?? '')}/${a.id}/${a.isrent}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list = await res.json();
        // если похожих нет показываем заглушку
        if (!Array.isArray(list) || !list.length) {
            similar.innerHTML = '<div class="catalog-empty">Ничего не найдено.</div>';
            return;
        }
        // рисуем карточки похожих объявлений
        similar.innerHTML = list.map(ap => `
            <article class="catalog-card">
                <div class="catalog-card-image">
                    ${ap.cover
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
        // при ошибке показываем её в блоке похожих
        similar.innerHTML = `<div class="catalog-empty text-danger">server ${esc(e.message)}</div>`;
    }
}
