import dotenv from "dotenv"
import express, { json } from 'express'
import helmet from 'helmet'
import swaggerUi from 'swagger-ui-express'
import pool from "./db"
import swaggerFile from './swagger-output.json' with { type: 'json' }


const app = express()
dotenv.config()

app.use(json(), helmet())
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));

async function main(){

    app.get('/', (req,res) =>{
        res.status(200).json({
            message: "hello"
        })
    })
    app.get('/users', async (req, res) => {
        try {
            const result = await pool.query( 'SELECT * FROM users ORDER BY id');
            res.json(result.rows);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Ошибка базы данных' });
        }
    });




    app.listen(process.env.SERVER_PORT || 3000, ()=>{
        console.log(`сервер запущен и готов к работе`)
        console.log(`server http://localhost:${process.env.SERVER_PORT || 3000}`)
        console.log(`swagger http://localhost:${process.env.SERVER_PORT || 3000}/api-docs`)
    })
}

main()