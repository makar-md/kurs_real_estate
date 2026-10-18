async function getUser(){
    const res = await fetch('/user/getData',{
        credentials: "include",
    })
    const result = await res.json();
    if (!res.ok) {
        throw new Error(result.message || result.error);
    }
    return result;
}

document.addEventListener('DOMContentLoaded', async () => {
    const profile = document.getElementById("profile-form");
    const avatar_a = document.getElementById("avatar_preview")
    let userData;
    try{
        userData = await getUser();
        profile.first_name.value = userData.first_name;
        profile.sur_name.value = userData.sur_name;
        profile.email.value = userData.email;
        profile.tel.value = userData.tel;
        avatar_a.src = `/uploadFiles/userAvatar/${userData.avatar_file}`;
    } catch(e){
        console.log(e.message)
        alert(e.message)
    }
    
});


const tel = document.getElementById("tel")
tel.addEventListener("input", () => {
    let digits = tel.value.replace(/\D/g, "");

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

    tel.value = formatted;
});

const avatar = document.getElementById("avatar_preview")
const avatarInput = document.getElementById("avatar_input")

avatarInput.addEventListener("change", (e) => { 
    uploadAvatar(e.target.files[0]); 
})
async function uploadAvatar(file) {
    if (!file) return;
    avatar.src = URL.createObjectURL(file);
    const formData = new FormData();
    formData.append("folder", "userAvatar");
    formData.append("avatar", file);
    try{
        const res = await fetch("/user/uploadAvatar",{
            method: "POST",
            credentials: "include",
            body: formData
        })
        const resData = await res.json();
        if(!res.ok){
            alert(resData.message)
            return;
        }
        console.log(res)
    } catch(e) {
        alert(e.message);
    }
}

async function deleteAvatar(){
    try{
        const res = await api("/delete/avatar",{
            method: "DELETE" 
        })
        const resData = await res.json()
        if(!res.ok){
            alert(resData)
            return;
        }
        setUser(prev => ({
            ...prev,
            avatar: resData.avatar
        }))
    } catch (e){
        alert(e.message)
    }
}


