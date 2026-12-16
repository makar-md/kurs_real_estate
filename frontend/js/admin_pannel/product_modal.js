// отвечает за добавление фото в модальном окне: выбор файлов, превью, drag-and-drop и удаление
const dropzone = document.getElementById('apartment_dropzone');   // зона загрузки фото
const imageInput = document.getElementById('apartment_images');   // поле выбора файлов
const imageGrid = document.getElementById('apartment_image_grid'); // сетка превью

let selectedImages = []; // выбранные пользователем файлы

// отрисовываем превью выбранных фото
function renderImages() {
    imageGrid.replaceChildren();

    selectedImages.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'apartment-image-item';
        item.title = 'Нажмите, чтобы удалить фото';

        const img = document.createElement('img');
        img.alt = file.name;
        img.src = URL.createObjectURL(file);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'apartment-image-remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Удалить ${file.name}`);

        // удаляем фото из списка и перерисовываем превью
        function removeImage() {
            URL.revokeObjectURL(img.src);
            selectedImages.splice(index, 1);
            renderImages();
        }

        // клик по крестику не должен удалять фото дважды
        remove.addEventListener('click', event => {
            event.stopPropagation();
            removeImage();
        });

        // клик по всей карточке тоже удаляет фото
        item.addEventListener('click', removeImage);

        item.append(img, remove);
        imageGrid.append(item);
    });
}

// добавляем подходящие по типу файлы (не больше 10)
function addImages(files) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const validImages = Array.from(files).filter(file =>
        allowedTypes.includes(file.type)
    );

    selectedImages = [...selectedImages, ...validImages].slice(0, 10);
    renderImages();
}

// клик по зоне загрузки открывает выбор файлов
dropzone.addEventListener('click', () => imageInput.click());

// и с клавиатуры тоже
dropzone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        imageInput.click();
    }
});

// при выборе файлов добавляем их и очищаем поле
imageInput.addEventListener('change', () => {
    addImages(imageInput.files);
    imageInput.value = '';
});

// подсвечиваем зону при перетаскивании
dropzone.addEventListener('dragover', event => {
    event.preventDefault();
    dropzone.classList.add('dragover');
});

dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
});

// добавляем файлы после отпускания
dropzone.addEventListener('drop', event => {
    event.preventDefault();
    dropzone.classList.remove('dragover');
    addImages(event.dataTransfer.files);
});
