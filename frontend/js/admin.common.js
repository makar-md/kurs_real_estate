const sidebar = document.getElementById("admin-sidebar");
const overlay = document.getElementById("admin-overlay");
const menuToggle = document.getElementById("admin-menu-toggle");

function closeSidebar() {
    sidebar?.classList.remove("show");
    overlay?.classList.remove("show");
}

menuToggle?.addEventListener("click", () => {
    sidebar?.classList.toggle("show");
    overlay?.classList.toggle("show");
});

overlay?.addEventListener("click", closeSidebar);

document.querySelectorAll(".sidebar-link").forEach(link => {
    if (link.href === window.location.href) {
        link.classList.add("active");
    }
});
