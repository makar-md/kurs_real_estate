import pool from "./utils/db.js"
import { deleteFile } from "./utils/deleteFile.js"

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
        const t = await deleteFile(result.avatar_file)
        const dbDataUdate = await pool.query(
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
        const t = await deleteFile(result.avatar)
        res.status(200).json(result.avatar);
    } catch (e){
        return res.status(500).json({message: e.message})
    }
}