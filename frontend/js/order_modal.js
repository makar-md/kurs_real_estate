document.getElementById('contactForm').addEventListener('submit', async(event)=>{
    event.preventDefault();
    const formData = new FormData(document.getElementById('contactForm'));
    const data = Object.fromEntries(formData.entries());


    const id = Number(location.pathname.split('/').filter(Boolean).pop());
    console.log(data)
    try {
        const res = await fetch(`/order/${id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await res.json()
        if (!res.ok) {
            throw new Error(result.message);
        }
        alert(result.message)
         bootstrap.Modal.getInstance(
            document.getElementById('contactModal')
        )?.hide();
    } catch (e) {
        console.log(e)
        alert(e)
    }
})