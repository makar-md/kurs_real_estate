import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from "../utils/db.js"
const SALT = 10

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function registerNewUser(req,res){
    const {email, password, firstName, surName, tel} =  req.body;
    const data = {email, password, firstName, surName, tel};

    if(!validateEmail(data.email)){
        return res.status(400).json({message: "неверный формат почты"})
    }
    try{
        const isExist = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [data.email]
        );
        if (isExist.rowCount > 0){
            return res.status(400).json({message: "пользователь с такими данными уже существует"})
        }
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
}

export async function userLogIn(req,res){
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
        const match = await bcrypt.compare(password, user.hash_password)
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
}

export async function userLogOut(req,res){
    res.clearCookie("token", {
        httpOnly: true,
        sameSite: "lax",
        secure: false
    });

    res.json({ message: "Logged out" });
}