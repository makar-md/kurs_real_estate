import bcrypt from 'bcryptjs'
import pool from "../utils/db.js"
import { deleteFile } from "../utils/deleteFile.js"

export async function UploadAvatar(req,res){
    try{
        const dbData = await pool.query(
            "update users set avatar_file = $1 where id = $2",
            [req.file.filename, req.user.userId]
        )
        const result = dbData.rows[0];
        res.status(200).json({
            avatar: req.file.filename
        })
    } catch (e){ 
        res.status(500).json({message: e.message})
    }  
}

export async function DeleteAvatar(req,res){
    try{
        const dbData = await pool.query(
            "SELECT avatar_file from users where id=$1",
            [req.user.userId]
        )
        const result = dbData.rows[0];
        await deleteFile(result.avatar_file)
        await pool.query(
            "update users set avatar_file = null where id = $1",
            [req.user.userId]
        )
        res.status(200).json({
            avatar: null
        })
    } catch (e){ 
        res.status(500).json({message: e.message})
    }
}

export async function GetAvatar(req, res){
    const token = req.cookies.refreshToken;
    if(!token){
        return res.status(401).json({message: "no token"})
    }
    try{
        const dbData = await pool.query(
            "SELECT avatar_file from users where id=$1",
            [req.user.userId]
        )
        const result = dbData.rows[0];
        await deleteFile(result.avatar)
        res.status(200).json(result.avatar);
    } catch (e){
        return res.status(500).json({message: e.message})
    }
}
export async function getProfileData(req,res){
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
}

export async function updateProfileData(req,res){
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
                return res.status(400).json({message: "Введите текущий пароль."});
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
            return res.status(409).json({message: "Этот email уже используется."});
        }
        return res.status(500).json({message: "Ошибка сервера при обновлении данных."});
    }
}

export async function getUserOrders(req,res){
    const id = req.user.userId;
    try {
        const data = await pool.query(`
            select o.id, (select name from order_statuses where id = o.status_id) as status_name, o.description, o.created_at, o.apartment_id  from orders o
            where o.user_id = $1`, [id])
        return res.status(200).json(data.rows)    
    } catch (error) {
        return res.status(500).json({message: error.message })
    }
}

export async function cancelUserOrder(req,res){
    const userId = req.user.userId;
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId < 1) {
        return res.status(400).json({ message: 'Некорректный ID заявки' });
    }

    try {
        const orderResult = await pool.query(
            `SELECT o.id, os.name AS status_name
             FROM orders o
             JOIN order_statuses os ON os.id = o.status_id
             WHERE o.id = $1 AND o.user_id = $2`,
            [orderId, userId]
        );

        if (!orderResult.rowCount) {
            return res.status(404).json({ message: 'Заявка не найдена' });
        }

        const status = orderResult.rows[0].status_name;

        if (status === 'Canceled') {
            return res.status(400).json({ message: 'Заявка уже отменена' });
        }

        if (status === 'Completed') {
            return res.status(400).json({ message: 'Нельзя отменить завершённую заявку' });
        }

        await pool.query(
            `UPDATE orders
             SET status_id = (SELECT id FROM order_statuses WHERE name = 'Canceled')
             WHERE id = $1 AND user_id = $2`,
            [orderId, userId]
        );

        return res.status(200).json({ message: 'Заявка отменена', status_name: 'Canceled' });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}