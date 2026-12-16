// отвечает за отправку заявки на объявление из модального окна на странице квартиры
// при отправке формы заявки
document.getElementById('contactForm').addEventListener('submit', async(event)=>{
    event.preventDefault(); // отменяем стандартную отправку формы
    const formData = new FormData(document.getElementById('contactForm')); // собираем данные формы
    const data = Object.fromEntries(formData.entries());


    const id = Number(location.pathname.split('/').filter(Boolean).pop()); // берём id объявления из адреса страницы
    console.log(data) // выводим данные в консоль для проверки
    try {
        // отправляем заявку на сервер
        const res = await fetch(`/order/${id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await res.json()
        // если запрос неудачный пробрасываем ошибку
        if (!res.ok) {
            throw new Error(result.message);
        }
        alert(result.message) // выводим сообщение сервера
        // закрываем модальное окно
         bootstrap.Modal.getInstance(
            document.getElementById('contactModal')
        )?.hide();
    } catch (e) {
        // при ошибке выводим её в консоль и показываем пользователю
        console.log(e)
        alert(e)
    }
})
