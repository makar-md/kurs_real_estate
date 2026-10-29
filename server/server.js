import bcrypt from 'bcryptjs'
import console from 'console'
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
        res.sendFile(path.join(ROOT, 'admin', 'admin_orders.html'));
    });
    app.get('/admin/products', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_products.html'));
    });
    app.get('/apartment/edit/:id', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_apartment_edit.html'));
    });
    app.get('/catalog', (req, res) => {
        res.sendFile(path.join(ROOT, 'catalog.html'));
    });
    app.get('/apartment/view/:id', (req, res) => {
        res.sendFile(path.join(ROOT, 'apartment.html'));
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
                ['user']
            );
            const roleId = role.rows[0].id;

            const status = await pool.query(
                "select id from statuses where name=$1",
                ['active']
            )
            const statusId = status.rows[0].id

            if (!role.rows.length) {
                return res.status(500).json({
                    message: 'Роль "пользователь" не найдена'
                });
            }

            if (!status.rows.length) {
                return res.status(500).json({
                    message: 'Статус "active" не найден'
                });
            }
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
            return res.status(500).json({message: e.message})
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

    //========== Работа с профилем ==========//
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
    app.get('/user/orders', auth, async(req,res)=>{
        const id = req.user.userId;
        try {
            const data = await pool.query(`
                select o.id, (select name from order_statuses where id = o.status_id) as status_name, o.description, o.created_at, o.apartment_id  from orders o
                where o.user_id = $1`, [id])
            return res.status(200).json(data.rows)    
        } catch (error) {
            return res.status(500).json({message: error.message })
        }
    })



    //========== Админка пользователи ==========//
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

    //========== Админка объявления ==========//
    app.get("/apartment/getRepair", auth, isAdmin, async(req, res)=>{
        try {
            const r = await pool.query('SELECT id, name FROM repair_categories ORDER BY name');
            res.json(r.rows);
        } catch (e) {
            res.status(500).json({ message: e.message });
        }
    })

    app.post("/apartment/create", auth, isAdmin, upload.array('images', 10), async(req, res)=>{
        const ownerId = req.user.userId;
        try{
            const data = JSON.parse(req.body.data);
            const { address, count_rooms, square, floor, price, repair_id, description, isRent } = data;
            await pool.query('BEGIN');
            const apartmentResult = await pool.query(
                `INSERT INTO apartments (address, count_rooms, square, floor, price, repair_id, description, user_id, isrent)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
                [ address.trim(), Number(count_rooms), Number(square), Number(floor), Number(price),
                    repair_id ? Number(repair_id) : null, description?.trim() || null, ownerId, isRent]
            );

            const apartmentId = apartmentResult.rows[0].id;


            for (const file of req.files || []) {
                await pool.query(
                    `INSERT INTO apartments_images (img, apartments_id) VALUES ($1, $2)`,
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
    app.get('/apartment/getStats', auth, isAdmin, async(req, res) =>{
        try {
            const dataDb = await pool.query(
                `select count(*) from apartments a ;`
            )
            const data = {
                total: Number(dataDb.rows[0].count),
            };
            return res.status(200).json(data);
        } catch (e){
            console.error('Ошибка получения статистики:', e);
            return res.status(500).json({ message: e.getMessage});
        }
    })
   app.get('/apartment/getData', auth, isAdmin, async(req, res) =>{
        const search = String(req.query.search || '').trim()
        try {
            const dataDb = await pool.query(
                `SELECT id, address, count_rooms, square, floor, price, isrent,
                 (select name from repair_categories where id = repair_id) as repair
                 FROM apartments a WHERE address ILIKE $1 ORDER BY id ASC`,
                [`%${search}%`]
            )
            return res.status(200).json(dataDb.rows);
        } catch (e){
            console.error('Ошибка получения объявлений:', e);
            return res.status(500).json({ message: e.getMessage});
        }
    })
    app.delete('/admin/apartment/:id/delete', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const result = await pool.query(`
                delete from apartments where id = $1 
            `, [id]);
            res.json({ message: 'объявление удалено' });
        } catch (e) {
            console.error('Ошибка удаления объявления:', e);
            res.status(500).json({ message: e.getMessage });
        }
    });


    //========== Каталог ==========//
    app.get('/apartment/getCatalog', async (req, res) => {
        const search = String(req.query.search || '').trim();

        const sortMap = {
            price_asc: 'a.price ASC',
            price_desc: 'a.price DESC',
            name: 'a.address ASC',
            date: 'a.id DESC'
        };

        const order = sortMap[req.query.sort] || 'a.id DESC';
        const where = [];
        const params = [];

        try {
            // Поиск по адресу
            if (search) {
                params.push(`%${search}%`);
                where.push(`a.address ILIKE $${params.length}`);
            }

            // Фильтр по типу объявления: аренда / продажа
            const type = String(req.query.type || '');
            if (type === 'rent') {
                where.push('a.isrent = TRUE');
            } else if (type === 'sale') {
                where.push('a.isrent = FALSE');
            } else if (type !== '') {
                return res.status(400).json({
                    message: 'Некорректный тип объявления'
                });
            }

            // Фильтры по ремонту и количеству комнат
            for (const [key, column] of [
                ['repair', 'a.repair_id'],
                ['rooms', 'a.count_rooms']
            ]) {
                if (req.query[key]) {
                    const value = Number(req.query[key]);
                    params.push(value);
                    where.push(`${column} = $${params.length}`);
                }
            }

            // Фильтры по цене
            for (const [key, operator] of [
                ['price_min', '>='],
                ['price_max', '<=']
            ]) {
                if (req.query[key] !== undefined && req.query[key] !== '') {
                    const value = Number(req.query[key]);
                    params.push(value);
                    where.push(`a.price ${operator} $${params.length}`);
                }
            }

            // Проверка диапазона цен
            if (
                Number(req.query.price_min) > Number(req.query.price_max)
            ) {
                return res.status(400).json({
                    message: 'Минимальная цена не может превышать максимальную'
                });
            }

            const whereSql = where.length? `WHERE ${where.join(' AND ')}`: '';

            const result = await pool.query(`
                SELECT a.id, a.address, a.count_rooms, a.square, a.floor, a.price, a.repair_id, a.isrent, rc.name AS repair,
                ( SELECT ai.img FROM apartments_images ai WHERE ai.apartments_id = a.id ORDER BY ai.id LIMIT 1 ) AS cover
                FROM apartments a LEFT JOIN repair_categories rc ON rc.id = a.repair_id
                ${whereSql}
                ORDER BY ${order}
            `, params);
            return res.json(result.rows);
        } catch (e) {
            console.error('Ошибка получения объявлений:', e);
            return res.status(500).json({
                message: 'Не удалось получить объявления'
            });
        }
        });


    app.get('/catalog/apartment/:id/public', async (req, res) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ message: 'Некорректный ID квартиры' });
            }
            const apartment = await pool.query(`
                SELECT a.id, a.address, a.count_rooms, a.square, a.floor,
                    a.price, a.repair_id, a.description, rc.name AS repair, a.isrent
                FROM apartments a
                LEFT JOIN repair_categories rc ON rc.id = a.repair_id
                WHERE a.id = $1
            `, [id]);

            if (!apartment.rowCount) {
                return res.status(404).json({ message: 'Квартира не найдена' });
            }

            const images = await pool.query(`
                SELECT id, img
                FROM apartments_images
                WHERE apartments_id = $1
                ORDER BY id
            `, [id]);

            return res.json({ ...apartment.rows[0], images: images.rows });
        } catch (e) {
            console.error('Ошибка получения квартиры в каталоге:', e);
            return res.status(500).json({ message: 'Не удалось получить информацию о квартире' });
        }
    });

    app.get("/similar/:count_rooms/:square/:floor/:repair/:id/:isrent", async(req,res) => {
        const count_rooms = Number(req.params.count_rooms);
        const square =  Number(req.params.square);
        const floor =  Number(req.params.floor);
        const repair = req.params.repair;
        const id = req.params.id
        const isRent = req.params.isrent
        try {
            const result = await pool.query(`
                SELECT a.id, a.address, a.count_rooms, a.square, a.floor, a.price, a.repair_id, rc.name AS repair,
                (SELECT ai.img FROM apartments_images ai WHERE ai.apartments_id = a.id ORDER BY ai.id LIMIT 1) AS cover
                FROM apartments a LEFT JOIN repair_categories rc ON rc.id = a.repair_id
                where a.count_rooms = $1 AND a.square = $2  AND a.floor = $3 AND rc.name = $4 AND a.id != $5 AND isrent = $6
            `, [count_rooms, square, floor, repair, id, isRent]);

            return res.json(result.rows);
        } catch (e) {
            console.error('Ошибка получения похожих объявлений:', e);
            return res.status(500).json({ message: 'Не удалось получить объявления' });
        }
    })


    app.post('/order/:id', auth, async(req,res) =>{
        const apart_id = Number(req.params.id);  
        const user_id = req.user.userId
        const {fio, comment} =  req.body;
        try{
            const result = pool.query(
                `insert into orders (user_id, status_id, apartment_id, description) values($1,
                (select id from order_statuses where name = 'new'), $2, $3)`,
                [user_id, apart_id,comment ]
            )
            return res.status(200).json({message: "ваша заявка принята"})
        } catch(e){
           return res.status(500).json({message: e.getMessage})
        }
    })

    // Статистика заявок
    app.get('/admin/orders/stats', auth, isAdmin, async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE os.name = 'new')::int AS pending, COUNT(*) FILTER (WHERE os.name = 'Completed')::int AS completed
                FROM orders o JOIN order_statuses os ON os.id = o.status_id `);
            res.json(result.rows[0]);
        } catch (error) {
            console.error('Ошибка статистики заявок:', error);
            res.status(500).json({ message: 'Не удалось загрузить статистику' });
        }
    });
    
    // Список заявок с фильтрами
    app.get('/admin/orders', auth, isAdmin, async (req, res) => {
        try {
            const { user_id, date_from, date_to, status } = req.query;
            const where = [];
            const params = [];

            if (user_id) {
                if (!/^\d+$/.test(user_id) || Number(user_id) < 1) {
                    return res.status(400).json({ message: 'Некорректный ID пользователя' });
                }

                params.push(Number(user_id));
                where.push(`o.user_id = $${params.length}`);
            }

            if (date_from) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(date_from) ||
                    Number.isNaN(Date.parse(date_from))) {
                    return res.status(400).json({ message: 'Некорректная дата начала' });
                }

                params.push(date_from);
                where.push(`o.created_at >= $${params.length}::date`);
            }

            if (date_to) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(date_to) ||
                    Number.isNaN(Date.parse(date_to))) {
                    return res.status(400).json({ message: 'Некорректная дата окончания' });
                }

                params.push(date_to);
                where.push(`o.created_at < ($${params.length}::date + INTERVAL '1 day')`);
            }

            if (date_from && date_to && date_from > date_to) {
                return res.status(400).json({
                    message: 'Дата начала не может быть позже даты окончания'
                });
            }

            if (status) {
                params.push(status);
                where.push(`os.name = $${params.length}`);
            }

            const result = await pool.query(`
                SELECT o.id, o.user_id, o.apartment_id, o.description, o.created_at, os.name AS status_name, u.first_name,
                    u.sur_name, a.address AS apartment_address FROM orders o
                JOIN users u ON u.id = o.user_id
                JOIN order_statuses os ON os.id = o.status_id
                LEFT JOIN apartments a ON a.id = o.apartment_id
                ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                ORDER BY o.created_at DESC, o.id DESC
            `, params);

            res.json(result.rows);
        } catch (error) {
            console.error('Ошибка получения заявок:', error);
            res.status(500).json({ message: 'Не удалось загрузить заявки' });
        }
    });


    // Подробная информация о заявке
    app.get('/admin/orders/:id', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id < 1) {
                return res.status(400).json({ message: 'Некорректный ID заявки' });
            }

            const result = await pool.query(`
                SELECT o.id, o.user_id, o.apartment_id, o.description, o.created_at, os.name AS status_name,
                    u.first_name, u.sur_name, u.email, u.tel, a.address AS apartment_address FROM orders o
                JOIN users u ON u.id = o.user_id
                JOIN order_statuses os ON os.id = o.status_id
                LEFT JOIN apartments a ON a.id = o.apartment_id
                WHERE o.id = $1
            `, [id]);

            if (!result.rows.length) {
                return res.status(404).json({ message: 'Заявка не найдена' });
            }

            res.json(result.rows[0]);
        } catch (error) {
            console.error('Ошибка получения заявки:', error);
            res.status(500).json({ message: 'Не удалось загрузить заявку' });
        }
    });


    // Изменение статуса заявки
    app.patch('/admin/orders/:id/status', auth, isAdmin, async (req, res) => {
        try {
            const id = Number(req.params.id);
            const { status } = req.body;

            const allowedStatuses = ['new', 'Confirmed', 'Completed', 'Canceled'];

            if (!Number.isInteger(id) || id < 1) {
                return res.status(400).json({ message: 'Некорректный ID заявки' });
            }

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({ message: 'Некорректный статус' });
            }

            const result = await pool.query(`
                UPDATE orders SET status_id = ( SELECT id FROM order_statuses WHERE name = $1 )
                WHERE id = $2 RETURNING id
            `, [status, id]);

            if (!result.rowCount) {
                return res.status(404).json({ message: 'Заявка не найдена' });
            }

            res.json({ message: 'Статус обновлён' });
        } catch (error) {
            console.error('Ошибка изменения статуса:', error);
            res.status(500).json({ message: 'Не удалось изменить статус' });
        }
    });



    app.get('/apartment/:id', auth, isAdmin, async(req, res) => {
        try {
            const id = Number(req.params.id);

            const apartmentResult = await pool.query(
                `SELECT a.id, a.address, a.count_rooms, a.square, a.floor, a.price, a.repair_id, a.description, a.isrent
                FROM apartments a WHERE a.id = $1`,
                [id]
            );

            const imagesResult = await pool.query(
                `SELECT id, img FROM apartments_images WHERE apartments_id = $1 ORDER BY id`,
                [id]
            );

            return res.json({
                ...apartmentResult.rows[0],
                images: imagesResult.rows
            });
        } catch (error) {
            console.error('Ошибка получения квартиры:', error);
            return res.status(500).json({ message: 'Не удалось получить объявление' });
        }
    });
    
    app.put( '/apartment/:id', auth, isAdmin, upload.array('images', 10), async (req, res) => {
        let transactionStarted = false;
        try {
            const id = Number(req.params.id);
            const data = JSON.parse(req.body.data || '{}');
            const deletedImages = JSON.parse(req.body.deleted_images || '[]');

            const { address, count_rooms, square, floor, price, repair_id, description, isRent } = data;
            await pool.query('BEGIN');
            transactionStarted = true;

            const existing = await pool.query(
                'SELECT id FROM apartments WHERE id = $1',
                [id]
            );

            if (!existing.rowCount) {
                await pool.query('ROLLBACK');
                transactionStarted = false;
                return res.status(404).json({ message: 'Объявление не найдено' });
            }

            await pool.query(
                `UPDATE apartments SET address = $1, count_rooms = $2, square = $3, floor = $4, price = $5, repair_id = $6, description = $7 isrent=$9 WHERE id = $8`,
                [ address.trim(), Number(count_rooms), Number(square), Number(floor),
                    Number(price), repair_id ? Number(repair_id) : null, description?.trim() || null, id , isRent]
            );

            if (deletedImages.length) {
                await pool.query( `
                    DELETE FROM apartments_images WHERE apartments_id = $1 AND id = ANY($2::int[])
                    `,
                    [id, deletedImages]
                );
            }

            for (const file of req.files || []) {
                await pool.query(
                    `INSERT INTO apartments_images (img, apartments_id) VALUES ($1, $2)`,
                    [file.filename, id]
                );
            }

            await pool.query('COMMIT');
            transactionStarted = false;
            return res.json({ message: 'Объявление обновлено' });
        } catch (error) {
            if (pool && transactionStarted) {
                await pool.query('ROLLBACK');
            }

            if (req.files?.length) {
                await deleteFiles(req.files).catch(console.error);
            }

            console.error('Ошибка обновления квартиры:', error);
            return res.status(500).json({
                message: error.message === 'У квартиры может быть не более 10 фотографий'
                    ? error.message
                    : 'Не удалось обновить объявление'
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