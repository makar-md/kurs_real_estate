import console from 'console'
import cookieParser from 'cookie-parser'
import cors from "cors"
import dotenv from "dotenv"
import express, { json } from 'express'
import path, { dirname } from 'path'
import swaggerUi from 'swagger-ui-express'
import { fileURLToPath } from 'url'
import * as adminApartmertsController from './controllers/adminPanel/admin.apartments.controller.js'
import * as adminOrdersController from './controllers/adminPanel/admin.orders.controller.js'
import * as adminUsersController from './controllers/adminPanel/admin.users.controller.js'
import * as authController from "./controllers/auth.controller.js"
import * as catalogController from './controllers/catalog.controller.js'
import * as isRoleController from './controllers/isRole.controller.js'
import * as profileController from "./controllers/profile.controller.js"
import auth from "./midlwear/auth.js"
import isAdmin from "./midlwear/isAdmin.js"
import upload from "./midlwear/uploadFiles.js"
import swaggerFile from './swagger-output.json' with { type: 'json' }


const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const ROOT = path.join(__dirname, '..', 'frontend', 'pages')

const app = express()
dotenv.config()

app.use(json(), cookieParser())
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));
app.use(express.static(path.join(__dirname, '..', 'frontend')))
app.use(cors({
        origin: 'http://localhost:3000',
        credentials: true
    })
)
app.use("/uploadFiles", express.static("uploadFiles",));

async function main(){
    //========== Маршрутизация ==========//
    app.get('/', (req, res) => {
        res.sendFile(path.join(ROOT, 'index.html'));
    });
    app.get('/login', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'login.html'));
    })
    app.get('/register', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'register.html'));
    })
    app.get('/privacy', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'privacy.html'));
    })
    app.get('/contacts', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'contacts.html'));
    })
    app.get('/about', async(req, res) =>{
        res.sendFile(path.join(ROOT, 'about.html'));
    })
    app.get('/profile', auth, async(req, res) =>{
        res.sendFile(path.join(ROOT, 'profile.html'));
    })
    app.get('/admin/users', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_users.html'));
    });
    app.get('/admin/requests', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_orders.html'));
    });
    app.get('/admin/products', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_products.html'));
    });
    app.get('/apartment/edit/:id', auth, isAdmin, (req, res) => {
        res.sendFile(path.join(ROOT, 'admin', 'admin_apartment_edit.html'));
    });
    app.get('/catalog', (req, res) => {
        res.sendFile(path.join(ROOT, 'catalog.html'));
    });
    app.get('/apartment/view/:id', (req, res) => {
        res.sendFile(path.join(ROOT, 'apartment.html'));
    });

    //========== Регистрация ==========//
    app.post('/register/user', authController.registerNewUser)

    //========== Вход и выход ==========//
    app.post('/login/user', authController.userLogIn)
    app.post('/logout', authController.userLogOut);

    //========== Проверки на роль и авторизацию frontend ==========//
    // auth обязательно без скобок
    app.get('/isLogined',auth, isRoleController.userIsLogin)
    app.get('/isAdmin',auth, isAdmin, isRoleController.userIsAdmin)

    //========== Работа с профилем ==========//
    app.get('/user/getData', auth, profileController.getProfileData)
    app.patch("/user/updateData", auth, profileController.updateProfileData)
    app.get('/user/orders', auth, profileController.getUserOrders)
    app.patch('/user/orders/:id/cancel', auth, profileController.cancelUserOrder)
    app.get('/user/getAvatar', auth, profileController.GetAvatar);
    app.post('/user/uploadAvatar', auth, upload.single("avatar"), profileController.UploadAvatar);
    app.delete('/user/deleteAvatar', auth, profileController.DeleteAvatar);

    //========== Админка пользователи ==========//
    app.get('/admin/getStats', auth, isAdmin, adminUsersController.getUsersStat)
    app.get('/admin/getUsers', auth, isAdmin, adminUsersController.getUsersTable)
    app.patch('/admin/users/:id/status', auth, isAdmin, adminUsersController.updateUserStatus);
    app.patch('/admin/users/:id/role', auth, isAdmin, adminUsersController.updateUserRole);
    app.delete('/admin/users/:id/delete', auth, isAdmin, adminUsersController.deleteUser);

    //========== Админка заявки ==========//
    app.get('/admin/orders/stats', auth, isAdmin, adminOrdersController.getOrdersStats);
    app.get('/admin/orders', auth, isAdmin, adminOrdersController.getOrdersTable);
    app.get('/admin/orders/:id', auth, isAdmin, adminOrdersController.getCurrentOrder);
    app.patch('/admin/orders/:id/status', auth, isAdmin, adminOrdersController.editOrderStatus);

    //========== Каталог ==========//
    app.get('/apartment/getCatalog', catalogController.getCatalog);
    app.get('/catalog/apartment/:id/public', catalogController.getCurrentApartment);
    app.get("/similar/:count_rooms/:square/:floor/:repair/:id/:isrent", catalogController.getSimilarApartments)
    app.post('/order/:id', auth, catalogController.createOrder)

    //========== Админка объявления ==========//
    app.get('/apartment/getStats', auth, isAdmin, adminApartmertsController.getApartmentsStats)
    app.get("/apartment/getRepair", auth, isAdmin, adminApartmertsController.getRepairTypes)
    app.post("/apartment/create", auth, isAdmin, upload.array('images', 10), adminApartmertsController.createApartment);
    app.get('/apartment/getData', auth, isAdmin, adminApartmertsController.getApartmentsOnAddress)
    app.delete('/admin/apartment/:id/delete', auth, isAdmin, adminApartmertsController.deleteApartment);
    app.get('/apartment/:id', auth, isAdmin, adminApartmertsController.getApartmentToUpdate);
    app.put( '/apartment/:id', auth, isAdmin, upload.array('images', 10), adminApartmertsController.updateApartment);

    //========== 404 ==========//
    //после его ничегоне писать
    app.use((req, res) => {
        res.status(404).sendFile(path.join(ROOT, '404.html'));
    });

    app.listen(process.env.SERVER_PORT || 3000, ()=>{
        console.log(`сервер запущен и готов к работе`)
        console.log(`server http://localhost:${process.env.SERVER_PORT || 3000}`)
        console.log(`swagger http://localhost:${process.env.SERVER_PORT || 3000}/api-docs`)
    })
}

main()