(() => {
    const apartmentId = Number(window.location.pathname.split('/').pop());
    
    const form = document.getElementById('edit_apartment_form');
    const loading = document.getElementById('edit_loading');
    const titleId = document.getElementById('admin_title');
    const repairSel = document.getElementById('edit_repair');
    const dropzone = document.getElementById('edit_dropzone');
    const fileInput = document.getElementById('edit_images');
    const grid = document.getElementById('edit_image_grid');
    const saveBtn = document.getElementById('save_apartment_btn');

    const state = {
        existingImages: [],   
        deletedImageIds: [],  
        newFiles: [],         
    };

    const MAX_IMAGES = 10;


    function renderImages() {
        grid.innerHTML = '';

        state.existingImages.forEach(img => {
            const item = document.createElement('div');
            item.className = 'apartment-image-item';
            item.innerHTML = `
                <img src="/uploadFiles/apartments/${img.img}" alt="">
                <button type="button" class="apartment-image-remove" data-existing-id="${img.id}" title="Удалить">×</button>
            `;
            grid.appendChild(item);
        });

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

    function totalImages() {
        return state.existingImages.length + state.newFiles.length;
    }

    async function loadApartment() {
        try {
            const [aptRes, repairsRes] = await Promise.all([
                fetch(`/apartment/${apartmentId}`, { credentials: 'include' }),
                fetch('/apartment/getRepair', { credentials: 'include' }),
            ]);

            const apartment = await aptRes.json();
            const repairs   = await repairsRes.json();

            repairs.forEach(r => {
                const opt = document.createElement('option');
                opt.value = r.id;
                opt.textContent = r.name;
                repairSel.appendChild(opt);
            });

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
            loading.classList.add('d-none');
            form.classList.remove('d-none');
        } catch (e) {
            loading.textContent = e.message;
            loading.classList.add('text-danger');
        }
    }

    function addFiles(files) {
        const free = MAX_IMAGES - totalImages();
        if (free <= 0) {
            alert(`Можно загрузить не более ${MAX_IMAGES} фотографий`);
            return;
        }
        const slice = Array.from(files).slice(0, free);
        slice.forEach(file => {
            if (!file.type.startsWith('image/')) return;
            state.newFiles.push({ file, url: URL.createObjectURL(file) });
        });
        renderImages();
        
    }

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', e => {
        addFiles(e.target.files);
        fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach(ev =>
        dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); })
    );
    ['dragleave', 'drop'].forEach(ev =>
        dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); })
    );
    dropzone.addEventListener('drop', e => addFiles(e.dataTransfer.files));

    grid.addEventListener('click', e => {
        const btn = e.target.closest('.apartment-image-remove');
        if (!btn) return;

        if (btn.dataset.existingId) {
            const id = Number(btn.dataset.existingId);
            state.existingImages = state.existingImages.filter(i => i.id !== id);
            state.deletedImageIds.push(id);
        } else if (btn.dataset.newIdx !== undefined) {
            const idx = Number(btn.dataset.newIdx);
            URL.revokeObjectURL(state.newFiles[idx].url);
            state.newFiles.splice(idx, 1);
        }
        renderImages();
    });

    form.addEventListener('submit', async e => {
        e.preventDefault();
    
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

        const fd = new FormData();
        fd.append('folder', 'apartments');            
        fd.append('data', JSON.stringify(data));
        fd.append('deleted_images', JSON.stringify(state.deletedImageIds));
        state.newFiles.forEach(entry => fd.append('images', entry.file));

        saveBtn.disabled = true;
        const originalText = saveBtn.textContent;
        saveBtn.textContent = 'Сохранение…';

        try {
            const res = await fetch(`/apartment/${apartmentId}`, {
                method: 'PUT',
                credentials: 'include',
                body: fd,
            });

            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.message || 'Не удалось сохранить изменения');
            }

            window.location.href = '/admin/products';
        } catch (err) {
            alert(err.message);
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = originalText;
        }
    });

    window.addEventListener('beforeunload', () => {
        state.newFiles.forEach(f => URL.revokeObjectURL(f.url));
    });

    loadApartment();
})();