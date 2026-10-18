//========== Работа с файлами ==========// 
import fs from "fs"
import multer from "multer"
import path from "path"

const baseDir = path.resolve("uploadFiles");

const storage = multer.diskStorage({
    destination(req, file, cb) {
        const folder = req.body.folder;
        const uploadDir = path.join(baseDir, folder);

        if (!folder) {
            return cb(new Error("Не указан корректный номер папки"));
        }

        fs.mkdir(uploadDir, { recursive: true }, (err) => {
            if (err) return cb(err);
            cb(null, uploadDir);
        });
    },

    filename(req, file, cb) {
        const uniqueName =
            Date.now() + "-" +
            Math.round(Math.random() * 1000000) +
            path.extname(file.originalname);

        cb(null, uniqueName);
    }
});

const upload = multer({ storage });

export default upload;