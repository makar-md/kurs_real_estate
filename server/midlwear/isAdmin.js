//========== Промежуточнный слой проверки на админа ==========//
import jwt from "jsonwebtoken"
import pool from '../utils/db.js'

/**
 * функция для проверк роли пользователя по его id
 * @param {*} req 
 * @param {*} res 
 * @param {*} next 
 * @returns 
 */
export default async function(req, res, next){
    const token = req.cookies.token;
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded;
        const role = await pool.query(
            'SELECT id FROM roles WHERE name = $1',
            ['администратор']
        );
        const roleId = role.rows[0].id;

        if(req.user.roleId !== roleId ){
            return res.status(403).json({message:"недостаточно прав доступа"})
        }
        next();
    } catch (e){
        return res.status(401).json({ message: e.message });
    }
}