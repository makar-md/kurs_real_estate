// отвечает за показ ссылки «Админка» в меню для пользователей с ролью администратора
// добавление ссылки на админ панель для роли администратор
document.addEventListener("DOMContentLoaded", async () => {
    const desktopMenu = document.querySelector(".capsule-nav");     // меню в шапке на компьютере
    const mobileMenu = document.querySelector(".dropdown-menu");    // выпадающее меню на телефоне

    // убираем старые ссылки на админку, если они уже были
    document.querySelectorAll("#admin-link, #admin-link-mobile").forEach(link => link.remove());

    try {
        // получаем проверку на роль с сервера
        const response = await fetch("/isAdmin", {
            credentials: "include"
        });

        // если не админ выходим
        if (!response.ok) return;

        // иначе содаем кнопку в 2х меню десктоа и мобильном
        const desktopLink = document.createElement("a"); // ссылка для меню в шапке
        desktopLink.id = "admin-link";
        desktopLink.className = "capsule-link";
        desktopLink.href = "/admin/users";
        desktopLink.textContent = "Админка";

        const mobileItem = document.createElement("li"); // пункт мобильного меню
        const mobileLink = document.createElement("a");  // сама ссылка для телефона
        mobileLink.id = "admin-link-mobile";
        mobileLink.className = "dropdown-item";
        mobileLink.href = "/admin/users";
        mobileLink.textContent = "Админка";

        mobileItem.appendChild(mobileLink);

        const divider = mobileMenu?.querySelector(".dropdown-divider")?.parentElement; // разделитель перед пунктом

        // вставляем ссылку перед кнопкой входа в меню на компьютере
        if (desktopMenu) {
            const loginLink = desktopMenu.querySelector("#login");
            desktopMenu.insertBefore(desktopLink, loginLink);
        }

        // и добавляем пункт в мобильное меню
        if (mobileMenu) {
            mobileMenu.insertBefore(mobileItem, divider || null);
        }
    } catch (error) {
        // при ошибке выводим её в консоль
        console.error("Ошибка проверки прав администратора:", error);
    }
});
