// Create the http server
const http = require('node:http')

// Parse request urls
const URLs = require('node:url')

// Async file reads
const fs = require('node:fs/promises')

// Safe path for operations
const path = require('node:path')

// Cryptography node to hash the passwords
const crypt = require('node:crypto')

// Communicate with the env file to get the env variables so we can use  process.env
// Here we use dotenv which is a 3rd party library used to  fetch env variables from an env file withou having to declare them in the terminal
require('dotenv').config()

// Define the Pool const to communicate with the psql DB
// We use {} cause we are grabbing the constructor not a value
// pg is also a 3rd party library that make the communication with the db
const { Pool } = require('pg')


// Configurations

// Get the PORT our frontend is running on from the env file
const PORT = process.env.PORT

// The public folder where the frontend lives
// dirname is the main folder/container of our project (NAUTILUS_ERP)
const publicFolder = path.join(__dirname, 'public')

// Config the pool to connect to our DB via connectionString
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
})

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/js; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
}

function send_json(res, status, data, type = 'application/json; charset=utf-8') {
    // The status represents an HTTP status code like 404
    res.writeHead(status, { 'Content-Type': type })
    res.end(JSON.stringify(data))
}

async function read_json(req) {
    return new Promise((resolve, reject) => {
        let chunks = []

        req.on('data', (c) => {
            chunks.push(c)
        })

        req.on('end', () => {
            // Buffer traduces the data to binary 010100...
            const txt = Buffer.concat(chunks).toString('utf8')
            resolve(JSON.parse(txt))
        })

        req.on('error', () => {
            reject()
        })
    })
}

async function serve_static(res, pathname) {
    const requested = pathname === '/' ? 'index.html' : pathname
    const filePath = path.normalize(path.join(publicFolder, requested))
    if (!filePath.startsWith(publicFolder)) {
        return send_json(res, 400, { error: 'Unable to serve static page.' })
    }

    try {
        const data = await fs.readFile(filePath)
        const type = MIME[path.extname(filePath).toLowerCase()]
        res.writeHead(200, { 'Content-Type': type })
        res.end(data)
    } catch(err) {
        console.error('An error occured: ',  err)
        return send_json(res, 500, 'Internal server error')
    }
}

// API handling
async function handle_API_routes(req, res, pathname) {
    if (req.method === 'POST' && pathname === '/api/register') {
        try {
            const body = await read_json(req)
            const username = body.username
            const password = body.password

            if (!username || !password) {
                return send_json(res, 400, { error: 'username and password are required.' })
            }

            const { rows } = await pool.query(`
                SELECT username
                FROM users
                WHERE username = $1
            `, [username])

            if (rows.rowCount > 0) {
                return send_json(res, 409, { error: 'username already exists try a different one' })
            }

            await pool.query(`
                    INSERT INTO users (username, password_hash)
                    VALUES ($1, $2)
                `,[username, password])

            return send_json(res, 201, { ok: true })
        } catch (err) {
            console.error('An error occured: ',  err)
            return send_json(res, 500, { error: 'An internal error occured.' })
        }
    }

    if (req.method === 'POST' && pathname === '/api/login') {
        try {
            const body = await read_json(req)
            const username = body.username
            const password = body.password

            if (!username || !password){
                return send_json(res, 400, {error: 'username and password are required'})
            }

            // select the user from the db
            const { rows } = await pool.query(`
                SELECT id, username, password_hash
                FROM users AS u
                WHERE u.username = $1
            `, [username])

            if (rows.length <= 0) {
                return send_json(res, 401, {error: 'username does not exist'})
            }

            const user = rows[0]

            // verify if the user password matches the one in the db relative to this user
            if (user.password_hash !== password) {
                return send_json(res, 402,  {error: 'password does not exist please try again'})
            }

            return send_json(res, 201, {ok: 'welcome, ', username})
            
        } catch(err) {
            console.error('An error occured: ', err)
            return send_json(res, 500, {error: 'An error occured: ', err})
        }
    }
}

const server = http.createServer((req, res) => {
    try {
        const pathname = URLs.parse(req.url)
        const path = String(pathname.pathname);

        if (path.startsWith('/api/')) {
            return handle_API_routes(req, res, path)
        }
        return serve_static(res, path)
    } catch (err) {
        console.error('An error occured: ', err)
        return send_json(res, 500, 'Internal server error.')
    }
})

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
})