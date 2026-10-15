const form = document.getElementById("loginForm");
const errorsBlock = document.getElementById("formError");

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function fetchServer(data){
    const res = await fetch('/login/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    if (!res.ok) {
        throw new Error(result.error);
    }
    return result;
}

document.getElementById("submitBtn").addEventListener("click", async(event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if(!validateEmail(data.email)){
        errorsBlock.textContent = 'Неверный формат почты';
        return
    }
    data.tel = data.tel.replace(/[^\d+]/g, "");

    console.log(data)

    try {
        const res = await fetchServer(data)
        if (res) window.location.href = '/profile';
    } catch (e) {
        console.log(e)
        alert(e)
    }
});

