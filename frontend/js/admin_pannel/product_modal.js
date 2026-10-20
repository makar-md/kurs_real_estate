
const dropzone = document.getElementById('apartment_dropzone');
const imageInput = document.getElementById('apartment_images');
const imageGrid = document.getElementById('apartment_image_grid');

let selectedImages = [];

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

        function removeImage() {
            URL.revokeObjectURL(img.src);
            selectedImages.splice(index, 1);
            renderImages();
        }

        remove.addEventListener('click', event => {
            event.stopPropagation();
            removeImage();
        });

        item.addEventListener('click', removeImage);

        item.append(img, remove);
        imageGrid.append(item);
    });
}

function addImages(files) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const validImages = Array.from(files).filter(file =>
        allowedTypes.includes(file.type)
    );

    selectedImages = [...selectedImages, ...validImages].slice(0, 10);
    renderImages();
}

dropzone.addEventListener('click', () => imageInput.click());

dropzone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        imageInput.click();
    }
});

imageInput.addEventListener('change', () => {
    addImages(imageInput.files);
    imageInput.value = '';
});

dropzone.addEventListener('dragover', event => {
    event.preventDefault();
    dropzone.classList.add('dragover');
});

dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
});

dropzone.addEventListener('drop', event => {
    event.preventDefault();
    dropzone.classList.remove('dragover');
    addImages(event.dataTransfer.files);
});
