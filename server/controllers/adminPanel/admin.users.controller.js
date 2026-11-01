import pool from "../../utils/db.js"

export async function getUsersStat(req,res){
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
}
export async function getUsersTable(req,res){
    //текст почты для поиска по ней
    const search = String(req.query.search || '').trim()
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
}

export async function updateUserStatus(req,res){
    try {
        const id = Number(req.params.id);
        const { status } = req.body;
        await pool.query(`
            UPDATE users SET status_id = (SELECT id FROM statuses WHERE name = $1) WHERE id = $2 
        `, [status, id]);
        res.json({ message: 'Статус изменён' });
    } catch (e) {
        console.error('Ошибка изменения статуса:', e);
        res.status(500).json({ message: e.getMessage });
    }
}

export async function updateUserRole(req,res){
    try {
        const id = Number(req.params.id);
        const { role } = req.body;

        await pool.query(`
            UPDATE users SET role_id = (SELECT id FROM roles WHERE name = $1) WHERE id = $2
        `, [role, id]);

        res.json({ message: 'Роль изменена' });
    } catch (error) {
        console.error('Ошибка изменения роли:', error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
}
export async function deleteUser(req, res) {
    try {
        const id = Number(req.params.id);
        await pool.query(`
            delete from users where id = $1 
        `, [id]);
        res.json({ message: 'пользователь удален' });
    } catch (e) {
        console.error('Ошибка удаления пользователя:', e);
        res.status(500).json({ message: e.getMessage });
    }
}