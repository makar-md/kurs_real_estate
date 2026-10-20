document.addEventListener('DOMContentLoaded', async()=>{
    getStats()
    loadUsers()
})

async function getStats(){
    const res = await fetch('/admin/getStats',{ credentials: "include"})
    const result = await res.json();
    if(!res.ok){
        throw new Error(result.message || result.error);
    }
    const total = document.getElementById("total_users")
    const active = document.getElementById("active_users")
    const ban = document.getElementById("blocked_users")
    let stat;
    try{
        total.textContent = result.total;
        active.textContent = result.active
        ban.textContent = result.ban
    } catch(e){
        console.log(e.message)
        alert(e.message)
    }    
}

async function loadUsers(search='') {
    const tableBody = document.getElementById('users_table_body');

    try {
        const response = await fetch(`/admin/getUsers?search=${encodeURIComponent(search)}`, { credentials: 'include' });
        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        if (!data.length) {
            showMessage(tableBody, 'Пользователи не найдены', 'text-muted');
            return;
        }

        tableBody.replaceChildren(...data.map(createUserRow));

    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        showMessage(tableBody, 'Не удалось загрузить пользователей', 'text-danger');
    }
}


function createUserRow(user) {
    const tr = document.createElement('tr');
    const td_icon = document.createElement('td');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'delete_user';
    button.dataset.id = user.id;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '48 -912 864 864');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('fill', '#1f1f1f');
    svg.innerHTML = '<path d="M312-144q-29.7 0-50.85-21.15Q240-186.3 240-216v-480h-48v-72h192v-48h192v48h192v72h-48v479.57Q720-186 698.85-165T648-144H312Zm336-552H312v480h336v-480ZM384-288h72v-336h-72v336Zm120 0h72v-336h-72v336ZM312-696v480-480Z"/>';

    button.append(svg);
    td_icon.append(button);
    tr.append(td_icon);

    for (const value of [ user.id, user.first_name, user.sur_name, user.email, user.tel ]) {
        const td = document.createElement('td');
        td.textContent = value ?? '';
        tr.append(td);
    }
    
    const statusCell = document.createElement('td');
    const statusSelect = document.createElement('select');
    statusSelect.className = 'form-select form-select-sm status_select';
    statusSelect.dataset.id = user.id;

    for (const [value, label] of [
        ['active', 'Активен'],
        ['ban', 'Заблокирован']
    ]) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.selected = user.status === value;
        statusSelect.append(option);
    }

    statusCell.append(statusSelect);
    tr.append(statusCell);

    const roleCell = document.createElement('td');
    const roleSelect = document.createElement('select');
    roleSelect.className = 'form-select form-select-sm role_select';
    roleSelect.dataset.id = user.id;

    for (const [value, label] of [
        ['user', 'Пользователь'],
        ['admin', 'Администратор']
    ]) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.selected = user.role === value;
        roleSelect.append(option);
    }
    roleCell.append(roleSelect);
    tr.append(roleCell);
    return tr;
}


function showMessage(tableBody, text, className) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.className = `text-center ${className}`;
    td.textContent = text;
    tr.append(td);
    tableBody.replaceChildren(tr);
}

const searchInput = document.getElementById('user_search');

let searchTimer;

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        loadUsers(searchInput.value.trim());
    }, 500);
});


document.getElementById('users_table_body').addEventListener('change', async (event) => {
    const select = event.target;

    if (!select.matches('.status_select, .role_select')) return;

    const field = select.classList.contains('status_select') ? 'status' : 'role';
    const value = select.value;
    const id = select.dataset.id;
    try {
        const res = await fetch(`/admin/users/${id}/${field}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ [field]: value })
        });
        const result = await res.json();
        if (!res.ok) {
            throw new Error(result.message || 'Не удалось сохранить изменения');
        }
        await loadUsers();
        await getStats()
    } catch (error) {
        alert(error.message);
        await loadUsers();
    }
});

document.getElementById('users_table_body').addEventListener('click', async (event) => {
    const button = event.target.closest('.delete_user');
    if (!button) return;

    const id = button.dataset.id;
    if (!confirm('Удалить пользователя?')) return;

    try {
        const res = await fetch(`/admin/users/${id}/delete`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.message || 'Не удалось удалить пользователя');
        }

        await loadUsers();
        await getStats();
    } catch (error) {
        alert(error.message);
    }
});
