// отвечает за вход пользователя: проверяет email и отправляет форму авторизации на сервер
const form = document.getElementById("loginForm");          // получаем форму данных
const errorsBlock = document.getElementById("formError");   // блок для вывода ошибок

//  функция валидации email
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// отправка запроса на сервер
async function fetchServer(data){
    // путь, метод, загаловки данные из формы
    const res = await fetch('/login/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    // если запрос неудачный пробрасываем ошибку
    if (!res.ok) {
        throw new Error(result.message || result.error);
    }
    return result;
}

// при нажатии кнопки отправки формы
document.getElementById("submitBtn").addEventListener("click", async(event) => {
    event.preventDefault();

    // собираем данные формы в data
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // проверяем валидность email
    if(!validateEmail(data.email)){
        errorsBlock.textContent = 'Неверный формат почты';
        return
    }

    console.log(data)

    // отправляем запрос на сервер
    try {
        const res = await fetchServer(data)
        if (res) window.location.href = '/';
    } catch (e) {
        // при ошибки вывод её с помощью alert
        console.log(e)
        alert(e)
    }
});

