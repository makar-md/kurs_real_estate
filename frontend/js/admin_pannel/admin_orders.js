// отвечает за заявки в админ-панели: список, фильтры, статистика, просмотр и смена статуса
// ждём загрузку страницы
document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('requests-table-body'); // тело таблицы заявок
    const count = document.getElementById('requests-count');      // надпись с количеством заявок
    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById('request-modal')                 // модальное окно заявки
    );

    let selectedOrderId = null; // id выбранной заявки

    // названия статусов
    const statuses = {
        new: 'Новая',
        Confirmed: 'Подтверждена',
        Completed: 'Завершена',
        Canceled: 'Отменена'
    };

    // классы цветов для статусов
    const statusClasses = {
        new: 'text-bg-primary',
        Confirmed: 'text-bg-warning',
        Completed: 'text-bg-success',
        Canceled: 'text-bg-secondary'
    };

    // экранируем спецсимволы для безопасной вставки в HTML
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);

    // загружаем статистику по заявкам
    async function loadStats() {
        const res = await fetch('/admin/orders/stats', {
            credentials: 'include'
        });

        const data = await res.json();
        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) throw new Error(data.message || 'Ошибка загрузки статистики');

        // выводим цифры в карточки
        document.getElementById('total-requests').textContent = data.total;
        document.getElementById('pending-requests').textContent = data.pending;
        document.getElementById('completed-requests').textContent = data.completed;
    }

    // собираем строку запроса из фильтров
    function buildQuery() {
        const params = new URLSearchParams();

        const userId = document.getElementById('request-user-filter').value.trim();
        const dateFrom = document.getElementById('request-date-from').value;
        const dateTo = document.getElementById('request-date-to').value;
        const status = document.getElementById('request-status-filter').value;

        if (userId) params.set('user_id', userId);
        if (dateFrom) params.set('date_from', dateFrom);
        if (dateTo) params.set('date_to', dateTo);
        if (status) params.set('status', status);

        return params.toString();
    }

    // загружаем и отрисовываем список заявок
    async function loadOrders() {
        tbody.innerHTML = `<tr><td colspan="6" class="admin-empty">Загрузка заявок...</td></tr>`;

        try {
            // запрашиваем заявки с учётом фильтров
            const res = await fetch('/admin/orders?' + buildQuery(), {
                credentials: 'include'
            });
            const orders = await res.json();
            if (!res.ok) {
                throw new Error(orders.message || 'Не удалось загрузить заявки');
            }
            // если заявок нет показываем заглушку
            if (!orders.length) {
                tbody.innerHTML = `<tr><td colspan="6" class="admin-empty">Заявки не найдены</td></tr>`;
                count.textContent = 'Найдено: 0';
                return;
            }

            // рисуем строки таблицы
            tbody.innerHTML = orders.map(order => `
                <tr>
                    <td>${order.id}</td>
                    <td>
                        ${esc(order.first_name)} ${esc(order.sur_name)}
                        <div class="text-secondary small">
                            ID: ${order.user_id}
                        </div>
                    </td>
                    <td>${esc(formatDate(order.created_at))}</td>
                    <td>${esc(order.apartment_address || order.description || 'Без темы')}</td>
                    <td>
                        <span class="badge ${statusClasses[order.status_name] || 'text-bg-light'}">
                            ${esc(statuses[order.status_name] || order.status_name)}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-outline-dark"
                                data-action="details"
                                data-id="${order.id}">
                            Подробнее
                        </button>
                    </td>
                </tr>
            `).join('');

            count.textContent = `Найдено: ${orders.length}`;
        } catch (error) {
            // при ошибке показываем её в таблице
            tbody.innerHTML = `<tr><td colspan="6" class="text-danger">${esc(error.message)}</td></tr>`;
            count.textContent = 'Ошибка загрузки';
        }
    }

    // форматируем дату и время заявки
    function formatDate(value) {
        if (!value) return '—';
        return new Date(value).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // показываем подробности заявки в модальном окне
    async function showOrder(id) {
        try {
            // запрашиваем заявку по id
            const res = await fetch(`/admin/orders/${id}`, {
                credentials: 'include'
            });
            const order = await res.json();
            if (!res.ok) {
                throw new Error(order.message || 'Не удалось загрузить заявку');
            }
            selectedOrderId = order.id;
            // заполняем тело модального окна
            document.getElementById('request-details').innerHTML = `
                <div class="mb-3">
                    <div class="text-secondary small">Номер заявки</div>
                    <div class="fw-semibold">#${order.id}</div>
                </div>

                <div class="mb-3">
                    <div class="text-secondary small">Пользователь</div>
                    <div class="fw-semibold">
                        ${esc(order.first_name)} ${esc(order.sur_name)}
                    </div>
                    <div>${esc(order.email)}</div>
                    <div>${esc(order.tel)}</div>
                    <div class="text-secondary small">ID: ${order.user_id}</div>
                </div>

                <div class="mb-3">
                    <div class="text-secondary small">Объявление</div>
                    <div>${esc(order.apartment_address || 'Не указано')}</div>
                    ${order.apartment_id
                        ? `<a href="/apartment/view/${Number(order.apartment_id)}" target="_blank" rel="noopener">Открыть объявление</a>`
                        : ''}
                </div>

                <div class="mb-3">
                    <div class="text-secondary small">Комментарий</div>
                    <div class="text-break">${esc(order.description || 'Без комментария')}</div>
                </div>

                <div class="mb-3">
                    <div class="text-secondary small">Дата создания</div>
                    <div>${esc(formatDate(order.created_at))}</div>
                </div>

                <label for="request-new-status" class="form-label">Статус заявки</label>
                <select class="form-select" id="request-new-status">
                    ${Object.entries(statuses).map(([value, label]) => `
                        <option value="${value}" ${order.status_name === value ? 'selected' : ''}>
                            ${label}
                        </option>
                    `).join('')}
                </select>
            `;

            modal.show();
        } catch (error) {
            // при ошибке выводим её пользователю
            alert(error.message);
        }
    }

    // открываем заявку по клику на кнопку «Подробнее»
    tbody.addEventListener('click', event => {
        const button = event.target.closest('[data-action="details"]');
        if (button) showOrder(button.dataset.id);
    });

    // применяем фильтры
    document.getElementById('apply-request-filters').addEventListener('click', loadOrders);

    // сбрасываем фильтры и перезагружаем список
    document.getElementById('reset-request-filters').addEventListener('click', () => {
        document.getElementById('request-user-filter').value = '';
        document.getElementById('request-date-from').value = '';
        document.getElementById('request-date-to').value = '';
        document.getElementById('request-status-filter').value = '';
        loadOrders();
    });

    // сохраняем новый статус заявки
    document.getElementById('save-request-status').addEventListener('click', async () => {
            if (!selectedOrderId) return;
            const status = document.getElementById('request-new-status').value;
            try {
                // отправляем новый статус на сервер
                const res = await fetch(`/admin/orders/${selectedOrderId}/status`, {
                    method: 'PATCH',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ status })
                });
                const result = await res.json();
                if (!res.ok) {
                    throw new Error(result.message || 'Не удалось изменить статус');
                }
                modal.hide();
                await Promise.all([loadOrders(), loadStats()]); // обновляем список и статистику
            } catch (error) {
                alert(error.message);
            }
        });

    // загружаем заявки и статистику при открытии страницы
    Promise.all([loadOrders(), loadStats()]).catch(console.error);
});
