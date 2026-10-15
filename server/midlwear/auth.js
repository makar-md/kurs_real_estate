//========== Промежуточнный слой проверки токена ==========//
import jwt from "jsonwebtoken"

/**
 * функция для порверки пользователя на авторизацию
 * @param {*} req запрос
 * @param {*} res ответ
 * @param {*} next переход
 * @returns 
 */
export default function(req, res, next){
  const token = req.cookies.token

  if (!token) {
    return res.status(401).json({ message: "No token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}