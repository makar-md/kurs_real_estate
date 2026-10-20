document.addEventListener("DOMContentLoaded", async () => {
    const desktopMenu = document.querySelector(".capsule-nav");
    const mobileMenu = document.querySelector(".dropdown-menu");

    document.querySelectorAll("#admin-link, #admin-link-mobile").forEach(link => link.remove());

    try {
        const response = await fetch("/isAdmin", {
            credentials: "include"
        });

        if (!response.ok) return;

        const desktopLink = document.createElement("a");
        desktopLink.id = "admin-link";
        desktopLink.className = "capsule-link";
        desktopLink.href = "/admin/users";
        desktopLink.textContent = "Админка";

        const mobileItem = document.createElement("li");
        const mobileLink = document.createElement("a");
        mobileLink.id = "admin-link-mobile";
        mobileLink.className = "dropdown-item";
        mobileLink.href = "/admin/users";
        mobileLink.textContent = "Админка";

        mobileItem.appendChild(mobileLink);

        const divider = mobileMenu?.querySelector(".dropdown-divider")?.parentElement;

        if (desktopMenu) {
            const loginLink = desktopMenu.querySelector("#login");
            desktopMenu.insertBefore(desktopLink, loginLink);
        }

        if (mobileMenu) {
            mobileMenu.insertBefore(mobileItem, divider || null);
        }
    } catch (error) {
        console.error("Ошибка проверки прав администратора:", error);
    }
});