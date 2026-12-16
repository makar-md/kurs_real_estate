// отвечает за общее поведение админ-панели: боковое меню, затемнение и подсветку активного пункта
const sidebar = document.getElementById("admin-sidebar");          // боковое меню админки
const overlay = document.getElementById("admin-overlay");          // затемнённый фон при открытом меню
const menuToggle = document.getElementById("admin-menu-toggle");   // кнопка открытия меню

// закрытие бокового меню
function closeSidebar() {
    sidebar?.classList.remove("show");
    overlay?.classList.remove("show");
}

// при нажатии на кнопку меню переключаем его видимость
menuToggle?.addEventListener("click", () => {
    sidebar?.classList.toggle("show");
    overlay?.classList.toggle("show");
});

// закрываем меню при клике по фону
overlay?.addEventListener("click", closeSidebar);

// подсвечиваем пункт меню, который ведёт на текущую страницу
document.querySelectorAll(".sidebar-link").forEach(link => {
    if (link.href === window.location.href) {
        link.classList.add("active");
    }
});
