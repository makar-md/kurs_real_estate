import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import cors from "cors"
import dotenv from "dotenv"
import express, { json } from 'express'
import jwt from "jsonwebtoken"
import path, { dirname } from 'path'
import swaggerUi from 'swagger-ui-express'
import { fileURLToPath } from 'url'
import * as avatarController from "./avatar.controller.js"
import auth from "./midlwear/auth.js"
import isAdmin from "./midlwear/isAdmin.js"
import upload from "./midlwear/uploadFiles.js"
import swaggerFile from './swagger-output.json' with { type: 'json' }
import pool from './utils/db.js'
const SALT = 10         // шифроование


const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const ROOT = path.join(__dirname, '..', 'frontend', 'pages')

const app = express()
dotenv.config()

app.use(json(), cookieParser())
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));
app.use(express.static(path.join(__dirname, '..', 'frontend')))
app.use(cors({
        origin: 'http://localhost:3000',
        credentials: true
    })
)
app.use("/uploadFiles", express.static("uploadFiles",));

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function main(){

    //========== Маршрутизация ==========//
    app.get('/', (req, res) => {
        res.sendFile(path.join(ROOT, 'index.html'));
    });
    app.get('/login', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'login.html'));
    })
    app.get('/register', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'register.html'));
    })
    app.get('/privacy', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'privacy.html'));
    })
    app.get('/contacts', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'contacts.html'));
    })
    app.get('/about', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'about.html'));
    })
    app.get('/profile', auth, async(req, res) =>{
        res.sendFile(path.join(ROOT, 'profile.html'));
    })
    app.get('/admin/users', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_users.html'));
    });
    app.get('/admin/requests', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_requests.html'));
    });
    app.get('/admin/products', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_products.html'));
    });

    //========== Регистрация ==========//
    app.post('/register/user', async (req,res) =>{
        const {email, password, firstName, surName, tel} =  req.body;
        const data = {email, password, firstName, surName, tel};
        if(!validateEmail(data.email)){
            return res.status(400).json({message: "неверный формат почты"})
        }
        try{
            const result = await pool.query(
                'SELECT * FROM users WHERE email = $1',
                [data.email]
            );
            const role = await pool.query(
                'SELECT id FROM roles WHERE name = $1',
                ['пользователь']
            );
            const roleId = role.rows[0].id;
            const status = await pool.query(
                "select id from statuses where name=$1",
                ['active']
            )
            const statusId = status.rows[0].id
            if (result.rowCount > 0){
                return res.status(400).json({message: "пользователь с такими данными уже существует"})
            }
            const hash = await bcrypt.hash(password, SALT);

            const resultServer = await pool.query(
                 `INSERT INTO users (email, tel, first_name, sur_name, hash_password,  role_id, status_id)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    RETURNING id, email`,
                    [email, tel, firstName, surName, hash, roleId, statusId]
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


    //========== Вход и выход ==========//
    app.post('/login/user', async (req,res) =>{
        const {email, password} =  req.body;
        const data = {email, password};
        try{
            const dbData = await pool.query(
                'SELECT * FROM users WHERE email = $1',
                [data.email]
            );
            const status = await pool.query(
                "select id from statuses where name=$1",
                ['ban']
            )
            const statusId = status.rows[0]
            if (dbData.rowCount === 0){
                return res.status(400).json({message: "пользователь с такими данными не существует"})
            }
            const user = dbData.rows[0];
            const match = await bcrypt.compare(password, user.hash_password);

            if (!match) {
                return res.status(400).json({ message: "Неверный логин или пароль" });
            }
            if(user.statusId === statusId ){
                return res.status(400).json({ message: "Пользователь заблокирован" });
            }
            const token = jwt.sign(
                {
                    userId: user.id,
                    email: user.email,
                    roleId: user.role_id
                },
                process.env.JWT_SECRET,
                { expiresIn: "100h" }
            )
            res.cookie("token", token, {
                httpOnly: true,
                secure: false,
                sameSite: "lax",
                maxAge: 100000 * 60 * 60 * 1000
            })

            res.json({ message: "loggined" });
        } catch(e){
            console.error('Ошибка входа:', e);
            return res.status(500).json({message: "server error"})
        }
    })
    app.post('/logout', (req, res) => {
        res.clearCookie("token", {
            httpOnly: true,
            sameSite: "lax",
            secure: false
        });

        res.json({ message: "Logged out" });
    });


    //========== Проверки на роль и авторизацию frontend ==========//
    // auth обязательно без скобок
    app.get('/isLogined',auth, (req,res) =>{
        res.status(200).json({
            message: "ok",
            user: req.user
        });
    })
    app.get('/isAdmin',auth, isAdmin, (req,res) =>{
        res.status(200).json({
            message: "ok",
            user: req.user
        });
    })

    app.get('/user/getData', auth, async (req, res) =>{
        try{
            const dbData = await pool.query(
                'SELECT email, tel, first_name, sur_name, avatar_file FROM users WHERE id = $1',
                [req.user.userId]
            )
            const userData = dbData.rows[0];
            res.status(200).json(userData);
        } catch(e){
            return res.status(500).json({message: e.message})
        }
    })

    app.get('/user/getAvatar', auth, avatarController.GetAvatar);
    app.post('/user/uploadAvatar', auth, upload.single("avatar"), avatarController.UploadAvatar);
    app.delete('/user/deleteAvatar', auth, avatarController.DeleteAvatar);


    app.patch("/user/updateData", auth, async(req, res) =>{
        try {
            const {first_name, sur_name, email, tel, current_password, new_password } = req.body;
            const userId = req.user.userId;

            const userResult = await pool.query(
                "SELECT hash_password FROM users WHERE id = $1",
                [userId]
            );
            let passwordHash = userResult.rows[0].hash_password;

            if (new_password) {
                if (!current_password) {
                    return res.status(400).json({
                        message: "Введите текущий пароль."
                    });
                }

                const isValid = await bcrypt.compare( current_password, passwordHash );
                if (!isValid) {
                    return res.status(400).json({message: "Текущий пароль неверный."});
                }
                passwordHash = await bcrypt.hash(new_password, 12);
            }

            const updatedUser = await pool.query(
                `UPDATE users SET first_name = $1,  sur_name = $2, email = $3, tel = $4, hash_password = $5 WHERE id = $6
                RETURNING id, first_name, sur_name, email, tel`,
                [ first_name, sur_name, email, tel, passwordHash, userId ]
            );

            return res.status(200).json({ message: "Данные успешно обновлены.", user: updatedUser.rows[0] });
        } catch (e) {
            console.error(e);
            if (e.code === "23505") {
                return res.status(409).json({
                    message: "Этот email уже используется."
                });
            }
            return res.status(500).json({message: "Ошибка сервера при обновлении данных."});
        }
    })

    app.get('/admin/getStats', auth, isAdmin, async(req, res) =>{
        try {
            const dataDb = await pool.query(
                `select count(*), (select count(id) from users where status_id = (select id from statuses where name = 'active')) as active,
                    (select count(id) from users where status_id = (select id from statuses where name = 'ban')) as ban  from users;`
            )
            const data = {
                total: Number(dataDb.rows[0].count),
                active: Number(dataDb.rows[0].active),
                ban: Number(dataDb.rows[0].ban)
            };
            return res.status(200).json(data);
        } catch (e){
            console.error('Ошибка получения статистики:', e);
            return res.status(500).json({ message: e.getMessage});
        }
    })
   app.get('/admin/getUsers', auth, isAdmin, async(req, res) =>{
        const search = String(req.query.search || '').trim()
        const status = String(req.query.status || '');
        try {
            const dataDb = await pool.query(
                `SELECT id, first_name, sur_name, email, tel, (select name from statuses where id = status_id)as status,
                (select name from roles where id = role_id) as role
                FROM users WHERE email ILIKE $1 ORDER BY id ASC`,
                [`%${search}%`]
            )
            return res.status(200).json(dataDb.rows);
        } catch (e){
            console.error('Ошибка получения пользователей:', e);
            return res.status(500).json({ message: e.getMessage});
        }
    })
    
    app.patch('/admin/users/:id/status', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const { status } = req.body;

            const result = await pool.query(`
                UPDATE users SET status_id = (SELECT id FROM statuses WHERE name = $1) WHERE id = $2 
            `, [status, id]);
            res.json({ message: 'Статус изменён' });
        } catch (e) {
            console.error('Ошибка изменения статуса:', e);
            res.status(500).json({ message: e.getMessage });
        }
    });

    app.patch('/admin/users/:id/role', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const { role } = req.body;

            const result = await pool.query(`
                UPDATE users SET role_id = (SELECT id FROM roles WHERE name = $1) WHERE id = $2
            `, [role, id]);

            res.json({ message: 'Роль изменена' });
        } catch (error) {
            console.error('Ошибка изменения роли:', error);
            res.status(500).json({ message: 'Ошибка сервера' });
        }
    });
    app.delete('/admin/users/:id/delete', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const result = await pool.query(`
                delete from users where id = $1 
            `, [id]);
            res.json({ message: 'пользователь удалер' });
        } catch (e) {
            console.error('Ошибка удаления пользователя:', e);
            res.status(500).json({ message: e.getMessage });
        }
    });

    app.get("/apartament/getRepair", auth, isAdmin, async(req, res)=>{
        try{
            const dbData = await pool.query(`
                SELECT * FROM repair_categories    
            `)
            return res.status(200).json(dbData.rows)
        } catch (e){
            console.error('Ошибка получение ремонта:', error);
            return res.status(500).json({ message: 'Не удалось получить данные' });
        }
    })

    app.post("/apartament/create", auth, isAdmin, upload.array('images', 10), async(req, res)=>{
        const ownerId = req.user.userId;
        try{
            const data = JSON.parse(req.body.data);
            await pool.query('BEGIN');
            const apartmentResult = await pool.query(
                `INSERT INTO apartments (address, count_rooms, square, floor, price, repair_id, description, user_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
                [ data.address.trim(), Number(data.count_rooms), Number(data.square), Number(data.floor), Number(data.price),
                    data.repair_id ? Number(data.repair_id) : null, data.description?.trim() || null, ownerId]
            );

            const apartmentId = apartmentResult.rows[0].id;
            const files = req.files || [];

            for (const file of files) {
                await pool.query(
                    `INSERT INTO apartments_images (img, apartments_id)
                    VALUES ($1, $2)`,
                    [file.filename, apartmentId]
                );
            }

            await pool.query('COMMIT');

            return res.status(201).json({ message: 'Объявление создано'});
        } catch (error) {
            await pool.query('ROLLBACK');

            console.error('Ошибка создания объявления:', error);
            if (req.files?.length) {
                await deleteFiles(req.files);
            }
            return res.status(500).json({
                message: 'Не удалось создать объявление'
            });
        }
    });



    //========== 404 ==========//
    //после его ничегоне писать
    app.use((req, res) => {
        res.status(404).sendFile(path.join(ROOT, '404.html'));
    });

    app.listen(process.env.SERVER_PORT || 3000, ()=>{
        console.log(`сервер запущен и готов к работе`)
        console.log(`server http://localhost:${process.env.SERVER_PORT || 3000}`)
        console.log(`swagger http://localhost:${process.env.SERVER_PORT || 3000}/api-docs`)
    })
}

main()