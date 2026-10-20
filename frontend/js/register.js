const form = document.getElementById("registerForm");
const errorsBlock = document.getElementById("formError");
const phoneInput = document.getElementById("tel");

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
phoneInput.addEventListener("input", () => {
    let digits = phoneInput.value.replace(/\D/g, "");

    if (digits.startsWith("8")) {
        digits = "7" + digits.slice(1);
    } else if (!digits.startsWith("7")) {
        digits = "7" + digits;
    }
    digits = digits.slice(0, 11);

    let formatted = "+7";

    if (digits.length > 1) {
        formatted += " (" + digits.slice(1, 4);
    }

    if (digits.length >= 4) {
        formatted += ")";
    }

    if (digits.length > 4) {
        formatted += " " + digits.slice(4, 7);
    }

    if (digits.length > 7) {
        formatted += "-" + digits.slice(7, 9);
    }

    if (digits.length > 9) {
        formatted += "-" + digits.slice(9, 11);
    }

    phoneInput.value = formatted;
});

async function fetchServer(data){
    const res = await fetch('/register/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    if (!res.ok) {
        throw new Error(result.message);
    }
    return result;
}

document.getElementById("submitBtn").addEventListener("click", async(event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if(data.password !== data.confirmPassword){
        errorsBlock.textContent ='Пароли должны совпадать';
        return
    }
    if(!validateEmail(data.email)){
        errorsBlock.textContent = 'Неверный формат почты';
        return
    }
    data.tel = data.tel.replace(/[^\d+]/g, "");

    console.log(data)

    try {
        const res = await fetchServer(data)
        if (res) window.location.href = '/login';
    } catch (e) {
        console.log(e)
        alert(e)
    }
});

