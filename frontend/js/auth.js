document.addEventListener("DOMContentLoaded", async () => {
    const buttons = document.querySelectorAll("#login, #mobile-login");

    if (!buttons.length) return;

    let isLoggedIn = false;

    try {
        const response = await fetch("/isLogined", {
            credentials: "include"
        });

        isLoggedIn = response.ok;
    } catch (error) {
        console.error("Ошибка проверки авторизации:", error);
    }

    buttons.forEach(button => {
        button.textContent = isLoggedIn ? "Выйти" : "Войти";
        button.href = isLoggedIn ? "#" : "/login";

        if (isLoggedIn) {
            button.addEventListener("click", async event => {
                event.preventDefault();

                const response = await fetch("/logout", {
                    method: "POST",
                    credentials: "include"
                });

                if (response.ok) {
                    window.location.href = "/login";
                }
            });
        }
    });
});