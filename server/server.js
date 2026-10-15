import bcrypt from 'bcryptjs'
import dotenv from "dotenv"
import express, { json } from 'express'
import helmet from 'helmet'
import path, { dirname } from 'path'
import swaggerUi from 'swagger-ui-express'
import { fileURLToPath } from 'url'
import pool from './db.js'
import swaggerFile from './swagger-output.json' with { type: 'json' }
const SALT = 10


const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const ROOT = path.join(__dirname, '..', 'frontend', 'pages')

const app = express()
dotenv.config()

app.use(json(), helmet())
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));
app.use(express.static(path.join(__dirname, '..', 'frontend')))

async function main(){
    app.get('/', (req, res) => {
        res.sendFile(path.join(ROOT, 'index.html'));
    });
    app.get('/login', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'login.html'));
    })
    app.get('/register', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'register.html'));
    })
    app.post('/register/user', async (req,res) =>{
        const {email, password, firstName, surName, tel} =  req.body;
        const data = {email, password, firstName, surName, tel};
        try{
            const result = await pool.query(
                'SELECT * FROM users WHERE email = $1',
                [data.email]
            );
            if (result.rowCount > 0){
                return res.status(400).json({message: "пользователь с такими данными уже существует"})
            }
            const hash = await bcrypt.hash(password, SALT);

            const resultServer = await pool.query(
                 `INSERT INTO users (email, tel, first_name, sur_name, hash_password,  role_id)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING id, email`,
                    [email, tel, firstName, surName, hash, 1]
            );
            const user = resultServer.rows[0];
            res.status(200).json({
                id: user.id,
                email: user.email,
                message: "user register"
            });
        } catch(e){
            console.error('Ошибка регистрации:', e);
            return res.status(500).json({message: "server error"})
        }
    })

    app.post('/login/user', async (req,res) =>{
        const {email, password} =  req.body;
        const data = {email, password};
        try{
            const result = await pool.query(
                'SELECT * FROM users WHERE email = $1',
                [data.email]
            );
            if (result.rowCount === 0){
                return res.status(400).json({message: "пользователь с такими данными не существует"})
            }
            const hash = await bcrypt.hash(password, SALT);


            const resultServer = await pool.query(
                `SELECT * FROM users WHERE email = $1 and hash_password = $2 RETURNING id`,
                [email, hash]
            );
            const user = resultServer.rows[0];

            //TODO ДОбавить jwt tocken

            res.status(200).json({
                id: user.id,
                message: "user login"
            });
        } catch(e){
            console.error('Ошибка регистрации:', e);
            return res.status(500).json({message: "server error"})
        }
    })

    app.listen(process.env.SERVER_PORT || 3000, ()=>{
        console.log(`сервер запущен и готов к работе`)
        console.log(`server http://localhost:${process.env.SERVER_PORT || 3000}`)
        console.log(`swagger http://localhost:${process.env.SERVER_PORT || 3000}/api-docs`)
    })
}

main()