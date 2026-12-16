// отвечает за личный кабинет: данные профиля, аватар, смену пароля, список заявок и их отмену
// получаем данные текущего пользователя с сервера
async function getUser(){
    const res = await fetch('/user/getData',{
        credentials: "include",
    })
    const result = await res.json();
    // если запрос неудачный пробрасываем ошибку
    if (!res.ok) {
        throw new Error(result.message || result.error);
    }
    return result;
}

// при загрузке страницы заполняем форму профиля
document.addEventListener('DOMContentLoaded', async () => {
    const profile = document.getElementById("profile-form");        // форма профиля
    const avatar_a = document.getElementById("avatar_preview")       // превью аватара
    let userData;
    try{
        userData = await getUser();
        profile.first_name.value = userData.first_name;
        profile.sur_name.value = userData.sur_name;
        profile.email.value = userData.email;
        profile.tel.value = userData.tel;
        // ставим аватар пользователя или картинку по умолчанию
        avatar_a.src = userData.avatar_file ? `/uploadFiles/userAvatar/${userData.avatar_file}` : '/assets/default_avatar.webp';
    } catch(e){
        // при ошибке выводим её в консоль и пользователю
        console.log(e.message)
        alert(e.message)
    }
    
});


// маска для ввода телефона
const tel = document.getElementById("tel")
tel.addEventListener("input", () => {
    let digits = tel.value.replace(/\D/g, ""); // оставляем только цифры

    // заменяем 8 на 7 и добавляем 7 в начало, если её нет
    if (digits.startsWith("8")) {
        digits = "7" + digits.slice(1);
    } else if (!digits.startsWith("7")) {
        digits = "7" + digits;
    }
    digits = digits.slice(0, 11); // не больше 11 цифр

    let formatted = "+7"; // начинаем с кода страны

    // добавляем код города
    if (digits.length > 1) {
        formatted += " (" + digits.slice(1, 4);
    }

    if (digits.length >= 4) {
        formatted += ")";
    }

    // добавляем остальные части номера
    if (digits.length > 4) {
        formatted += " " + digits.slice(4, 7);
    }

    if (digits.length > 7) {
        formatted += "-" + digits.slice(7, 9);
    }

    if (digits.length > 9) {
        formatted += "-" + digits.slice(9, 11);
    }

    tel.value = formatted;
});

const avatar = document.getElementById("avatar_preview") // превью аватара
const avatarInput = document.getElementById("avatar_input") // поле выбора файла аватара

// при выборе файла загружаем новый аватар
avatarInput.addEventListener("change", (e) => { 
    uploadAvatar(e.target.files[0]); 
})
// отправляем аватар на сервер
async function uploadAvatar(file) {
    if (!file) return;
    avatar.src = URL.createObjectURL(file); // сразу показываем выбранное фото
    const formData = new FormData();
    formData.append("folder", "userAvatar");
    formData.append("avatar", file);
    try{
        // отправляем файл на сервер
        const res = await fetch("/user/uploadAvatar",{
            method: "POST",
            credentials: "include",
            body: formData
        })
        const resData = await res.json();
        // если загрузка не удалась показываем сообщение
        if(!res.ok){
            alert(resData.message)
            return;
        }
        console.log(res)
    } catch(e) {
        // при ошибке выводим её пользователю
        alert(e.message);
    }
}

// удаление аватара
async function deleteAvatar(){
    try{
        const res = await api("/delete/avatar",{
            method: "DELETE" 
        })
        const resData = await res.json()
        // если удалить не удалось показываем ошибку
        if(!res.ok){
            alert(resData)
            return;
        }
        setUser(prev => ({
            ...prev,
            avatar: resData.avatar
        }))
    } catch (e){
        alert(e.message)
    }
}

const deleteAvatarBtn = document.getElementById("delete-avatar"); // кнопка удаления аватара
deleteAvatarBtn.addEventListener("click", deleteAvatar);
// удаление аватара (эта версия перекрывает функцию выше)
async function deleteAvatar() {
    try {
        // отправляем запрос на удаление
        const res = await fetch("/user/deleteAvatar", {
            method: "DELETE",
            credentials: "include"
        });

        const resData = await res.json();

        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) {
            throw new Error(resData.message || "Не удалось удалить аватар");
        }

        avatar.src = "/assets/default_avatar.webp"; // возвращаем стандартную картинку
        avatarInput.value = "";                     // очищаем поле выбора файла

        alert("Фотография удалена");
    } catch (e) {
        alert(e.message);
    }
}

const profile = document.getElementById("profile-form"); // форма профиля
// при отправке формы сохраняем данные профиля
profile.addEventListener("submit", async (e) => {
    e.preventDefault();

    const currentPassword = profile.current_password.value;
    const newPassword = profile.new_password.value;
    const confirmPassword = profile.confirm_password.value;

    // если пользователь решил сменить пароль проверяем поля
    if (newPassword || confirmPassword || currentPassword) {
        // все три поля должны быть заполнены
        if (!currentPassword || !newPassword || !confirmPassword) {
            profileMessage.textContent = "Заполните все поля пароля.";
            return;
        }

        // новый пароль должен быть достаточно длинным
        if (newPassword.length < 8) {
            profileMessage.textContent = "Новый пароль должен содержать минимум 8 символов.";
            return;
        }

        // пароли должны совпадать
        if (newPassword !== confirmPassword) {
            profileMessage.textContent = "Пароли не совпадают.";
            return;
        }
    }

    // собираем данные формы
    const data = {
        first_name: profile.first_name.value.trim(),
        sur_name: profile.sur_name.value.trim(),
        email: profile.email.value.trim(),
        tel: "+7" + profile.tel.value.replace(/\D/g, "").replace(/^7/, ""),
        current_password: currentPassword,
        new_password: newPassword
    };

    try {
        // отправляем данные на сервер
        const res = await fetch("/user/updateData", {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) {
            throw new Error(result.message || "Не удалось обновить данные");
        }

        alert("Данные успешно обновлены.");

        // очищаем поля пароля
        profile.current_password.value = "";
        profile.new_password.value = "";
        profile.confirm_password.value = "";
    } catch (e) {
        // при ошибке показываем её в блоке сообщения
        profileMessage.textContent = e.message;
    }
});

// загружаем заявки пользователя
async function loadUserOrders() {
    const container = document.getElementById('orders-container'); // контейнер карточек заявок
    const emptyBlock = document.getElementById('orders-empty');    // заглушка «заявок нет»
    const loader = document.getElementById('orders-loader');      // индикатор загрузки

    if (!container) return;

    container.innerHTML = '';
    emptyBlock.classList.add('d-none');
    loader.classList.remove('d-none');

    try {
        // запрашиваем заявки пользователя
        const res = await fetch('/user/orders', {
            credentials: 'include'
        });
        const orders = await res.json();
        console.log(orders)
        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) {
            throw new Error(orders.message || 'Не удалось загрузить заявки');
        }
        loader.classList.add('d-none');
        // если заявок нет показываем заглушку
        if (!orders || orders.length === 0) {
            emptyBlock.classList.remove('d-none');
            return;
        }
        console.log(orders)
        // создаём карточку для каждой заявки
        orders.forEach(order => {
            const card = createOrderCard(order);
            container.appendChild(card);
        });
    } catch (error) {
        // при ошибке скрываем загрузку и показываем сообщение
        loader.classList.add('d-none');
        console.error('Ошибка загрузки заявок:', error);
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger mb-0">${error.message}</div>
            </div>
        `;
    }
}

// отменяем заявку пользователя
async function cancelOrder(orderId) {
    if (!confirm('Отменить эту заявку?')) return;

    try {
        // отправляем запрос на отмену
        const res = await fetch(`/user/orders/${orderId}/cancel`, {
            method: 'PATCH',
            credentials: 'include'
        });

        const result = await res.json();

        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) {
            throw new Error(result.message || 'Не удалось отменить заявку');
        }

        alert(result.message || 'Заявка отменена');
        await loadUserOrders(); // обновляем список заявок
    } catch (e) {
        alert(e.message);
    }
}

// создаём карточку заявки
function createOrderCard(order) {
    const col = document.createElement('div'); // обёртка карточки
    col.className = 'col-md-6 col-lg-4';
    const formattedDate = formatDate(order.created_at); // дата создания заявки
    const statusName = order.status_name || 'Обработка'; // название статуса
    const statusClass = getStatusClass(order.status_name); // класс цвета статуса

    const description = order.description ? escapeHtml(order.description): 'Без комментария'; // текст заявки
    const canCancel = order.status_name === 'new' || order.status_name === 'Confirmed'; // можно ли отменить заявку

    // рисуем карточку заявки
    col.innerHTML = `
        <div class="order-card card border-0 shadow-sm h-100" role="button" tabindex="0" data-id="${order.apartment_id}">
            <div class="card-body p-4 d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <span class="badge ${statusClass} rounded-pill px-3 py-2">${statusName}</span>
                    <span class="text-secondary small">#${order.id}</span>
                </div>

                <p class="order-desc text-dark mb-4">${description}</p>

                ${canCancel ? `
                <div class="mb-3">
                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3 cancel-order-btn" data-order-id="${order.id}">Отменить заявку</button>
                </div>` : ''}

                <div class="mt-auto d-flex justify-content-between align-items-center pt-3 border-top">
                    <span class="text-secondary small">${formattedDate}</span>
                    <span class="order-link small fw-semibold">К объявлению →</span>
                </div>
            </div>
        </div>
    `;
    const cardEl = col.querySelector('.order-card');
    const cancelBtn = col.querySelector('.cancel-order-btn');
    // при клике на кнопку отменяем заявку и не переходим по карточке
    if (cancelBtn) {
        cancelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            cancelOrder(order.id);
        });
    }
    // переход к объявлению по клику на карточку
    const goToApartment = () => {
        if (order.apartment_id) {
            window.location.href = `/apartment/view/${order.apartment_id}`;
        }
    };
    cardEl.addEventListener('click', goToApartment);
    // и по Enter или пробелу с клавиатуры
    cardEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            goToApartment();
        }
    });
    return col;
}

// форматируем дату в виде «дд месяц год»
function formatDate(isoString) {
    if (!isoString) return '—';
    const date = new Date(isoString);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });
}

// подбираем цвет бейджа для статуса заявки
function getStatusClass(status) {
    const map = {
        'new': 'bg-primary-subtle text-primary-emphasis',
        'Confirmed': 'bg-warning-subtle text-warning-emphasis',
        'Completed': 'bg-success-subtle text-success-emphasis',
        'Canceled': 'bg-secondary-subtle text-secondary-emphasis'
    };
    return map[status] || 'bg-light text-dark';
}

// экранируем HTML-символы в тексте
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// загружаем заявки после загрузки страницы
document.addEventListener('DOMContentLoaded', loadUserOrders);
