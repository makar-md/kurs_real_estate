
(() => {
    const root = document.getElementById('apartment_view');
    if (!root) return;

    const id = Number(location.pathname.split('/').filter(Boolean).pop());
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
    const money = n => Number.isFinite(Number(n))
        ? new Intl.NumberFormat('ru-RU').format(Number(n)) + ' ₽'
        : 'Цена не указана';

    async function load() {
        try {
            if (!Number.isSafeInteger(id) || id < 1) throw Error('Некорректный ID');

            const res = await fetch(`/catalog/apartment/${id}/public`);
            if (!res.ok) throw Error(res.status === 404
                ? 'Объявление не найдено'
                : 'Ошибка загрузки объявления');

            const a = await res.json();
            const images = (a.images || []).filter(i => i?.img);

            root.innerHTML = `
                <section class="apartment-heading">
                    <div>
                        <div class="apartment-eyebrow">Объект недвижимости</div>
                        <h1 class="apartment-title">${esc(a.address || 'Квартира')}</h1>
                        <div class="apartment-meta">
                            ${esc(a.count_rooms)} комн. · ${esc(a.square)} м² ·
                            ${esc(a.floor)} этаж ${a.repair ? '· ' + esc(a.repair) : ''}
                        </div>
                    </div>
                    <div class="apartment-status">Объявление</div>
                </section>

                <div class="apartment-gallery">
                    ${images.length ? images.map((i, n) => `
                        <div class="apartment-photo">
                            <img
                                src="/uploadFiles/apartments/${encodeURIComponent(i.img)}"
                                alt="${esc(a.address || 'Квартира')}"
                                loading="${n ? 'lazy' : 'eager'}"
                            >
                        </div>
                    `).join('') : `
                        <div class="apartment-photo">
                            <div class="apartment-photo-empty">Нет фотографий</div>
                        </div>
                    `}
                </div>

                <section class="apartment-content">
                    <div class="apartment-info-card">
                        <h2 class="apartment-section-title">Об объекте</h2>
                        <p class="apartment-description">
                            ${esc(a.description || 'Описание не добавлено.')}
                        </p>

                        <div class="apartment-features">
                            <div class="apartment-feature">
                                <div class="feature-label">Комнаты</div>
                                <div class="feature-value">${esc(a.count_rooms ?? '—')}</div>
                            </div>
                            <div class="apartment-feature">
                                <div class="feature-label">Площадь</div>
                                <div class="feature-value">${esc(a.square ?? '—')} м²</div>
                            </div>
                            <div class="apartment-feature">
                                <div class="feature-label">Этаж</div>
                                <div class="feature-value">${esc(a.floor ?? '—')}</div>
                            </div>
                            <div class="apartment-feature">
                                <div class="feature-label">Ремонт</div>
                                <div class="feature-value">${esc(a.repair || '—')}</div>
                            </div>
                        </div>
                    </div>

                    <aside class="apartment-price-card">
                        <div class="price-label">Стоимость объекта</div>
                        <div class="apartment-price">${money(a.price)}</div>
                        <a class="apartment-contact-btn" href="/contacts">
                            Связаться с нами
                        </a>
                    </aside>
                </section>
            `;

            document.title = `${a.address || 'Квартира'} | VeyraMind`;
        } catch (e) {
            console.error(e);
            root.innerHTML = `
                <div class="apartment-error">
                    <h2>Не удалось загрузить объявление</h2>
                    <p>${esc(e.message)}</p>
                    <a href="/catalog">Вернуться в каталог</a>
                </div>`;
        }
    }

    load();
})();
