import pool from "../utils/db.js"

export async function getCatalog(req,res){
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
            return res.status(400).json({message: 'Некорректный тип объявления'});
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
        if (Number(req.query.price_min) > Number(req.query.price_max)) {
            return res.status(400).json({message: 'Минимальная цена не может превышать максимальную'});
        }

        const whereSql = where.length? `WHERE ${where.join(' AND ')}`: '';

        const result = await pool.query(`
            SELECT a.id, a.address, a.count_rooms, a.square, a.floor, a.price, a.repair_id, a.isrent, rc.name AS repair,
            ( SELECT ai.img FROM apartments_images ai WHERE ai.apartments_id = a.id ORDER BY ai.id LIMIT 1 ) AS cover
            FROM apartments a LEFT JOIN repair_categories rc ON rc.id = a.repair_id
            ${whereSql} ORDER BY ${order}
        `, params);
        return res.json(result.rows);
    } catch (e) {
        console.error('Ошибка получения объявлений:', e);
        return res.status(500).json({message: 'Не удалось получить объявления'});
    }
}

export async function getCurrentApartment(req,res){
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'Некорректный ID квартиры' });
        }
        const apartment = await pool.query(
            ` SELECT a.id, a.address, a.count_rooms, a.square, a.floor,
                a.price, a.repair_id, a.description, rc.name AS repair, a.isrent
            FROM apartments a LEFT JOIN repair_categories rc ON rc.id = a.repair_id
            WHERE a.id = $1`,
            [id]
        );
        if (!apartment.rowCount) {
            return res.status(404).json({ message: 'Квартира не найдена' });
        }
        const images = await pool.query(
            `SELECT id, img FROM apartments_images WHERE apartments_id = $1 ORDER BY id`,
            [id]
        );
        return res.json({ ...apartment.rows[0], images: images.rows });
    } catch (e) {
        console.error('Ошибка получения квартиры в каталоге:', e);
        return res.status(500).json({ message: 'Не удалось получить информацию о квартире' });
    }
}

export async function getSimilarApartments(req,res){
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
}

export async function createOrder(req,res){
    const apart_id = Number(req.params.id);  
    const user_id = req.user.userId
    const {fio, comment} =  req.body;
    try{
        pool.query(
            `insert into orders (user_id, status_id, apartment_id, description) values($1,
            (select id from order_statuses where name = 'new'), $2, $3)`,
            [user_id, apart_id,comment ]
        )
        return res.status(200).json({message: "ваша заявка принята"})
    } catch(e){
        return res.status(500).json({message: e.getMessage})
    }
}