const express=require('express')
const router=express.Router();

const {addGoal,searchAllGoal,updateGoal,deleteGoal}=require('../controllers/goalControllers')
const {middleware}=require('../middlewares/Authmiddleware')

router.post("/addgoals",middleware,addGoal);
router.get("/allgoals",middleware,searchAllGoal)
router.put("/updategoal/:id/status", middleware, updateGoal);
router.delete("/deletegoal/:id", middleware, deleteGoal);

module.exports=router;
