// отвечает за регистрацию: маска телефона, проверка пароля и email, отправка формы на сервер
const form = document.getElementById("registerForm");       // получаем форму регистрации
const errorsBlock = document.getElementById("formError");   // блок для вывода ошибок
const phoneInput = document.getElementById("tel");           // поле для телефона

// функция валидации email
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// форматируем телефон по мере ввода в маске +7 (___) ___-__-__
phoneInput.addEventListener("input", () => {
    let digits = phoneInput.value.replace(/\D/g, ""); // оставляем только цифры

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

    phoneInput.value = formatted;
});

// отправка запроса на сервер
async function fetchServer(data){
    // путь, метод, заголовки и данные из формы
    const res = await fetch('/register/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    // если запрос неудачный пробрасываем ошибку
    if (!res.ok) {
        throw new Error(result.message);
    }
    return result;
}

// при нажатии кнопки отправки формы
document.getElementById("submitBtn").addEventListener("click", async(event) => {
    event.preventDefault();

    // собираем данные формы в data
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // проверяем совпадение паролей
    if(data.password !== data.confirmPassword){
        errorsBlock.textContent ='Пароли должны совпадать';
        return
    }
    // проверяем валидность email
    if(!validateEmail(data.email)){
        errorsBlock.textContent = 'Неверный формат почты';
        return
    }
    data.tel = data.tel.replace(/[^\d+]/g, ""); // оставляем в телефоне только цифры и плюс

    console.log(data)

    // отправляем запрос на сервер
    try {
        const res = await fetchServer(data)
        if (res) window.location.href = '/login';
    } catch (e) {
        // при ошибке выводим её в консоль и показываем пользователю
        console.log(e)
        alert(e)
    }
});
