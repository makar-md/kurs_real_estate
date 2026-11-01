import pool from "../../utils/db.js"

export async function getRepairTypes(req,res){
    try {
        const r = await pool.query('SELECT id, name FROM repair_categories ORDER BY name');
        res.json(r.rows);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
}

export async function getApartmentsStats(req,res){
    try {
        const dataDb = await pool.query(
            `SELECT count(*) FROM apartments;`
        )
        const data = {
            total: Number(dataDb.rows[0].count),
        };
        return res.status(200).json(data);
    } catch (e){
        console.error('Ошибка получения статистики:', e);
        return res.status(500).json({ message: e.getMessage});
    }
}

export async function createApartment(req,res){
    const ownerId = req.user.userId;
    try {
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
        return res.status(500).json({message: 'Не удалось создать объявление'});
    }
}

export async function getApartmentsOnAddress(req,res){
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
}

export async function deleteApartment(req,res){
    try {
        const id = Number(req.params.id);
        await pool.query(`
            DELETE FROM apartments WHERE id = $1 
        `, [id]);
        res.json({ message: 'объявление удалено' });
    } catch (e) {
        console.error('Ошибка удаления объявления:', e);
        res.status(500).json({ message: e.getMessage });
    }
}

export async function getApartmentToUpdate(req,res){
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
}

export async function updateApartment(req,res){
    let transactionStarted = false;
    try {
        const id = Number(req.params.id);
        const data = JSON.parse(req.body.data);
        const deletedImages = JSON.parse(req.body.deleted_images);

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
            `UPDATE apartments SET address = $1, count_rooms = $2, square = $3, floor = $4, price = $5, repair_id = $6, description = $7, isrent=$8 WHERE id = $9`,
            [ address.trim(), Number(count_rooms), Number(square), Number(floor),
                Number(price), repair_id ? Number(repair_id) : null, description?.trim() || null, isRent, id]
        );

        if (deletedImages.length) {
            await pool.query( 
                `DELETE FROM apartments_images WHERE apartments_id = $1 AND id = ANY($2::int[])`,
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
                ? error.message: 'Не удалось обновить объявление'
        });
    } 
}