document.addEventListener('DOMContentLoaded', async()=>{
    await getRepairs();
    await getStats();
    await loadApartments();
})
async function getRepairs(){
    const res = await fetch('/apartment/getRepair', {credentials: "include"})
    const result = await res.json();

    const repairSelect = document.createElement('select');
    repairSelect.name = "repair_id"
    repairSelect.className = "form-select"

    for (const i of result) {
        const option = document.createElement('option');
        option.value = i.id;
        option.textContent = i.name;
        repairSelect.append(option);
    }

    document.getElementById("select_repair").append(repairSelect)
}


const btn = document.getElementById("save_apartment_btn")
const form = document.getElementById('add_apartment_form');

form.addEventListener('submit', async(event)=>{
    event.preventDefault();
    await SaveRoute('/apartment/create', 'POST')
})

async function SaveRoute(url, method) {
    const formData = new FormData(form);
    formData.append('folder', 'apartments'); 
    const files = formData.getAll('images');
    formData.delete('images');
    const data = Object.fromEntries(formData.entries());
    files.forEach(file => {
        if (file instanceof File && file.size > 0) {
            formData.append('images', file);
        }
    });
    formData.append('data', JSON.stringify(data));

    try {
        const res = await fetch(url, {
            method,
            credentials: 'include',
            body: formData
        });
        const message = await res.json();
        if (!res.ok) {
            throw new Error(message.message || 'Не удалось создать объявление');
        }
        alert(message.message);
        form.reset();
        const modalElement = document.getElementById('add_apartment_modal');
        const modal = bootstrap.Modal.getInstance(modalElement);
        if (modal) {
            modal.hide();
        }
        loadApartments()
    } catch (error) {
        alert(error.message);
    }
}

async function getStats(){
    const res = await fetch('/apartment/getStats',{ credentials: "include"})
    const result = await res.json();
    if(!res.ok){
        throw new Error(result.message || result.error);
    }
    const total = document.getElementById("total_items")
    try{
        total.textContent = result.total;
    } catch(e){
        console.log(e.message)
        alert(e.message)
    }    
}

async function loadApartments(search='') {
    const tableBody = document.getElementById('apartments_table_body');

    try {
        const response = await fetch(`/apartment/getData?search=${encodeURIComponent(search)}`, { credentials: 'include' });
        const data = await response.json();

        if (!response.ok) throw new Error(data.message);

        if (!data.length) {
            showMessage(tableBody, 'Объявление не найдено', 'text-muted');
            return;
        }

        tableBody.replaceChildren(...data.map(createapartmentRow));

    } catch (error) {
        console.error('Ошибка загрузки объявлений:', error);
        showMessage(tableBody, 'Не удалось загрузить объявлений', 'text-danger');
    }
}


function createapartmentRow(apartment) {
    const tr = document.createElement('tr');
    const td_icon = document.createElement('td');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'delete_user';
    button.dataset.id = apartment.id;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '48 -912 864 864');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('fill', '#1f1f1f');
    svg.innerHTML = '<path d="M312-144q-29.7 0-50.85-21.15Q240-186.3 240-216v-480h-48v-72h192v-48h192v48h192v72h-48v479.57Q720-186 698.85-165T648-144H312Zm336-552H312v480h336v-480ZM384-288h72v-336h-72v336Zm120 0h72v-336h-72v336ZM312-696v480-480Z"/>';

    button.append(svg);
    td_icon.append(button);
    tr.append(td_icon);

    for (const value of [ apartment.id, apartment.address, apartment.count_rooms, apartment.square, apartment.floor, apartment.price, apartment.repair ]) {
        const td = document.createElement('td');
        td.textContent = value ?? '';
        tr.append(td);
    }
    tr.style.cursor = 'pointer';
    tr.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        window.location.href = `/apartment/edit/${apartment.id}`;
    });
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

const searchInput = document.getElementById('apartment_search');

let searchTimer;

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        loadApartments(searchInput.value.trim());
    }, 500);
});

document.getElementById('apartments_table_body').addEventListener('click', async (event) => {
    const button = event.target.closest('.delete_user');
    if (!button) return;

    const id = button.dataset.id;
    if (!confirm('Удалить объявление?')) return;

    try {
        const res = await fetch(`/admin/apartment/${id}/delete`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.message || 'Не удалось удалить объявление');
        }

        await loadApartments();
        await getStats();
    } catch (error) {
        alert(error.message);
    }
});