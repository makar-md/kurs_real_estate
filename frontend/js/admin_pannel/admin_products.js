document.addEventListener('DOMContentLoaded', async()=>{
    await getRepairs();
})
async function getRepairs(){
    const res = await fetch('/apartament/getRepair', {credentials: "include"})
    const result = await res.json();
    console.log(result)
    const repairSelect = document.createElement('select');
    repairSelect.name = "repair_id"
    repairSelect.className = "form-select"


    for (const i of result) {
        console.log("ok")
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
    await SaveRoute('/apartament/create', 'POST')
})

async function SaveRoute(url, method) {
    const formData = new FormData(form);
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
    } catch (error) {
        alert(error.message);
    }
}