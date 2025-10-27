function setGreet(username) {
    const greetMsg = document.getElementById('greeting');
    if (greetMsg) {
        greetMsg.textContent = 'Welcome ', username,  '!'
    }
}

function setUser(username) {
    localStorage.setItem('username', username)
}

function getUser() {
    const user = localStorage.getItem('username') || ''
    return user
}

function setMsg(msg) {
    infoMsg = document.getElementById('msg');
    if (infoMsg) {
        infoMsg.textContent = msg
    }
}

function cleanMsg() {
    infoMsg = document.getElementById('msg');
    if  (infoMsg) {
        infoMsg.textContent = ''
    }
}

async function callAuth(action, username, password) {
    const res = await fetch(`/api/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ username, password })
    })

    let data = await res.json()

    return { ok: res.ok, status: res.status, data }
}

function wireAuthForm() {
    const form = document.getElementById('get_in_form')
    const username = document.getElementById('username')
    const password = document.getElementById('password')
    const btnRegister = document.getElementById('btnRegister')
    const btnLogin = document.getElementById('btnLogin')

    const user = getUser()

    if (user) {
        setGreet(user)
    }

    btnRegister.addEventListener('click', async () => {
        cleanMsg();

        const u = username.value
        const p = password.value

        const { ok, data, status } = await callAuth('register', u, p)

        if (ok) {
            setUser(u);
            setGreet(u);
            setMsg('User registered successfully!')
        } else {
            setMsg(`Failed to register the user into the db. With error ${data.error}. And status ${status}`)
        }
    })

    btnLogin.addEventListener('click', async () =>  {
        cleanMsg();

        const u = username.value
        const p = password.value

        const { ok, data, status } = await callAuth('login', u, p)

        if (ok) {
            setUser(u)
            setGreet(u)
            setMsg('User logged in successfully!')
        } else {
            setMsg(`Failed to login the user. With error ${data.error}. And status ${status}`)
        }
    })
}

// Run once after the DOM is ready
window.addEventListener('DOMContentLoaded', wireAuthForm);