const express=require('express');
const router=express.Router();


const{Login,Register,User}=require('../controllers/userControllers');
const rateLimit=require('../middlewares/rateLimiter');
const {middleware,adminMiddleware}=require('../middlewares/Authmiddleware');

router.post("/login",rateLimit,Login);
router.post("/register", rateLimit,Register);
router.get("/users",middleware,adminMiddleware,User)

module.exports=router;