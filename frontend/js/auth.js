// отвечает за кнопки «Войти/Выйти» в шапке и мобильном меню: проверка авторизации и выход
// ждём загрузку страницы
document.addEventListener("DOMContentLoaded", async () => {
    const buttons = document.querySelectorAll("#login, #mobile-login"); // кнопки входа в шапке и мобильном меню

    // если кнопок нет выходим
    if (!buttons.length) return;

    let isLoggedIn = false; // флаг авторизации

    try {
        // проверяем авторизацию на сервере
        const response = await fetch("/isLogined", {
            credentials: "include"
        });

        isLoggedIn = response.ok; // если запрос успешный — пользователь вошёл
    } catch (error) {
        // при ошибке выводим её в консоль
        console.error("Ошибка проверки авторизации:", error);
    }

    // обновляем кнопки в зависимости от авторизации
    buttons.forEach(button => {
        button.textContent = isLoggedIn ? "Выйти" : "Войти"; // меняем надпись
        button.href = isLoggedIn ? "#" : "/login";           // и ссылку

        // если пользователь вошёл добавляем выход по клику
        if (isLoggedIn) {
            button.addEventListener("click", async event => {
                event.preventDefault();

                // отправляем запрос на выход
                const response = await fetch("/logout", {
                    method: "POST",
                    credentials: "include"
                });

                // если вышло успешно возвращаем на главную
                if (response.ok) {
                    window.location.href = "/";
                }
            });
        }
    });
});
