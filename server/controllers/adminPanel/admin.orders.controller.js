import pool from "../../utils/db.js"

export async function getOrdersStats(req,res){
    try {
        const result = await pool.query(
            ` SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE os.name = 'new')::int AS pending, COUNT(*) FILTER (WHERE os.name = 'Completed')::int AS completed
            FROM orders o JOIN order_statuses os ON os.id = o.status_id `);
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ошибка статистики заявок:', error);
        res.status(500).json({ message: 'Не удалось загрузить статистику' });
    }
}

export async function getOrdersTable(req,res){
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
            return res.status(400).json({message: 'Дата начала не может быть позже даты окончания'});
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
}

export async function getCurrentOrder(req,res){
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
}
export async function editOrderStatus(req,res){
    try {
        const id = Number(req.params.id);
        const { status } = req.body;

        const dbStatuses = await pool.query(
            `SELECT name FROM order_statuses`
        )
        // const allowedStatuses = dbStatuses.rows;
        const allowedStatuses = dbStatuses.rows.map(row => row.name);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ message: 'Некорректный ID заявки' });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: 'Некорректный статус' });
        }

        const result = await pool.query(
            ` UPDATE orders SET 
              status_id = (SELECT id FROM order_statuses WHERE name = $1 )
              WHERE id = $2 RETURNING id`,
            [status, id]);

        if (!result.rowCount) {
            return res.status(404).json({ message: 'Заявка не найдена' });
        }
        res.json({ message: 'Статус обновлён' });
    } catch (error) {
        console.error('Ошибка изменения статуса:', error);
        res.status(500).json({ message: 'Не удалось изменить статус' });
    }
}