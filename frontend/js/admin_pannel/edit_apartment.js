// отвечает за редактирование объявления: загрузка данных, работа с фотографиями и сохранение изменений
(() => {
    const apartmentId = Number(window.location.pathname.split('/').pop()); // id редактируемого объявления
    
    const form = document.getElementById('edit_apartment_form');       // форма редактирования
    const loading = document.getElementById('edit_loading');           // блок загрузки
    const titleId = document.getElementById('admin_title');            // заголовок с номером квартиры
    const repairSel = document.getElementById('edit_repair');          // выпадающий список ремонта
    const dropzone = document.getElementById('edit_dropzone');         // зона загрузки фото
    const fileInput = document.getElementById('edit_images');          // поле выбора файлов
    const grid = document.getElementById('edit_image_grid');           // сетка с фото
    const saveBtn = document.getElementById('save_apartment_btn');     // кнопка сохранения

    // состояние страницы с фотографиями
    const state = {
        existingImages: [],   // уже загруженные фото
        deletedImageIds: [],  // id удаляемых фото
        newFiles: [],         // новые выбранные файлы
    };

    const MAX_IMAGES = 10; // максимум фотографий у объявления


    // отрисовываем список фотографий
    function renderImages() {
        grid.innerHTML = '';

        // сначала показываем существующие фото
        state.existingImages.forEach(img => {
            const item = document.createElement('div');
            item.className = 'apartment-image-item';
            item.innerHTML = `
                <img src="/uploadFiles/apartments/${img.img}" alt="">
                <button type="button" class="apartment-image-remove" data-existing-id="${img.id}" title="Удалить">×</button>
            `;
            grid.appendChild(item);
        });

        // затем новые выбранные файлы
        state.newFiles.forEach((entry, idx) => {
            const item = document.createElement('div');
            item.className = 'apartment-image-item';
            item.innerHTML = `
                <img src="${entry.url}" alt="">
                <button type="button" class="apartment-image-remove" data-new-idx="${idx}" title="Убрать">×</button>
            `;
            grid.appendChild(item);
        });
    }

    // считаем общее количество фото
    function totalImages() {
        return state.existingImages.length + state.newFiles.length;
    }

    // загружаем объявление и варианты ремонта
    async function loadApartment() {
        try {
            const [aptRes, repairsRes] = await Promise.all([
                fetch(`/apartment/${apartmentId}`, { credentials: 'include' }),
                fetch('/apartment/getRepair', { credentials: 'include' }),
            ]);

            const apartment = await aptRes.json();
            const repairs   = await repairsRes.json();

            // заполняем список ремонта
            repairs.forEach(r => {
                const opt = document.createElement('option');
                opt.value = r.id;
                opt.textContent = r.name;
                repairSel.appendChild(opt);
            });

            // заполняем поля формы
            document.getElementById('edit_address').value = apartment.address ?? '';
            document.getElementById('edit_rooms').value = apartment.count_rooms ?? '';
            document.getElementById('edit_square').value = apartment.square ?? '';
            document.getElementById('edit_floor').value = apartment.floor ?? '';
            document.getElementById('edit_price').value = apartment.price ?? '';
            document.getElementById('edit_description').value = apartment.description ?? '';
            document.getElementById('apartment_is_rent').checked = apartment.isrent ?? false;
            repairSel.value = apartment.repair_id ?? '';

            titleId.textContent = `Редактирование квартиры #${apartment.id}`;

            state.existingImages = apartment.images || [];
            renderImages();
            loading.classList.add('d-none');    // скрываем загрузку
            form.classList.remove('d-none');    // показываем форму
        } catch (e) {
            // при ошибке показываем её вместо формы
            loading.textContent = e.message;
            loading.classList.add('text-danger');
        }
    }

    // добавляем выбранные файлы в список
    function addFiles(files) {
        const free = MAX_IMAGES - totalImages(); // сколько ещё можно добавить
        if (free <= 0) {
            alert(`Можно загрузить не более ${MAX_IMAGES} фотографий`);
            return;
        }
        const slice = Array.from(files).slice(0, free);
        slice.forEach(file => {
            if (!file.type.startsWith('image/')) return; // берём только картинки
            state.newFiles.push({ file, url: URL.createObjectURL(file) });
        });
        renderImages();
        
    }

    // клик по зоне загрузки открывает выбор файлов
    dropzone.addEventListener('click', () => fileInput.click());
    // и с клавиатуры тоже
    dropzone.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    // при выборе файлов добавляем их и очищаем поле
    fileInput.addEventListener('change', e => {
        addFiles(e.target.files);
        fileInput.value = '';
    });

    // подсвечиваем зону при перетаскивании файлов
    ['dragenter', 'dragover'].forEach(ev =>
        dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); })
    );
    ['dragleave', 'drop'].forEach(ev =>
        dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); })
    );
    // и добавляем файлы после отпускания
    dropzone.addEventListener('drop', e => addFiles(e.dataTransfer.files));

    // удаляем фото по клику на крестик
    grid.addEventListener('click', e => {
        const btn = e.target.closest('.apartment-image-remove');
        if (!btn) return;

        // существующее фото запоминаем на удаление
        if (btn.dataset.existingId) {
            const id = Number(btn.dataset.existingId);
            state.existingImages = state.existingImages.filter(i => i.id !== id);
            state.deletedImageIds.push(id);
        } else if (btn.dataset.newIdx !== undefined) {
            // новое фото просто убираем из списка
            const idx = Number(btn.dataset.newIdx);
            URL.revokeObjectURL(state.newFiles[idx].url);
            state.newFiles.splice(idx, 1);
        }
        renderImages();
    });

    // при отправке формы сохраняем изменения
    form.addEventListener('submit', async e => {
        e.preventDefault();
    
        // собираем данные формы
        const data = {
            address: document.getElementById('edit_address').value.trim(),
            count_rooms: document.getElementById('edit_rooms').value,
            square: document.getElementById('edit_square').value,
            floor: document.getElementById('edit_floor').value,
            price: document.getElementById('edit_price').value,
            repair_id: repairSel.value || null,
            description: document.getElementById('edit_description').value.trim(),
            isRent: document.getElementById('apartment_is_rent')?.checked ?? false
        };

        // собираем FormData с данными и фото
        const fd = new FormData();
        fd.append('folder', 'apartments');            
        fd.append('data', JSON.stringify(data));
        fd.append('deleted_images', JSON.stringify(state.deletedImageIds));
        state.newFiles.forEach(entry => fd.append('images', entry.file));

        saveBtn.disabled = true; // блокируем кнопку на время сохранения
        const originalText = saveBtn.textContent;
        saveBtn.textContent = 'Сохранение…';

        try {
            // отправляем изменения на сервер
            const res = await fetch(`/apartment/${apartmentId}`, {
                method: 'PUT',
                credentials: 'include',
                body: fd,
            });

            // если запрос неудачный пробрасываем ошибку
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.message || 'Не удалось сохранить изменения');
            }

            window.location.href = '/admin/products'; // возвращаемся к списку объявлений
        } catch (err) {
            alert(err.message);
        } finally {
            // возвращаем кнопку в обычное состояние
            saveBtn.disabled = false;
            saveBtn.textContent = originalText;
        }
    });

    // при уходе со страницы освобождаем ссылки на новые фото
    window.addEventListener('beforeunload', () => {
        state.newFiles.forEach(f => URL.revokeObjectURL(f.url));
    });

    loadApartment();
})();
