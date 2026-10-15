import dotenv from "dotenv"
import express, { json } from 'express'
import helmet from 'helmet'
import path, { dirname } from 'path'
import swaggerUi from 'swagger-ui-express'
import { fileURLToPath } from 'url'
import swaggerFile from './swagger-output.json' with { type: 'json' }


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

    // app.get('/users', async (req, res) => {
    //     try {
    //         const result = await pool.query( 'SELECT * FROM users ORDER BY id');
    //         res.json(result.rows);
    //     } catch (error) {
    //         console.error(error);
    //         res.status(500).json({ error: 'Ошибка базы данных' });
    //     }
    // });



    app.listen(process.env.SERVER_PORT || 3000, ()=>{
        console.log(`сервер запущен и готов к работе`)
        console.log(`server http://localhost:${process.env.SERVER_PORT || 3000}`)
        console.log(`swagger http://localhost:${process.env.SERVER_PORT || 3000}/api-docs`)

        console.log(__dirname)
    })
}

main()