const express=require('express')
const router=express.Router();

const {addTask,SearchAllTask,SearchTaskById,updateTask,deleteTask}=require('../controllers/taskControllers')
const {middleware}=require('../middlewares/Authmiddleware')

router.post("/addtask",middleware,addTask);
router.get("/alltasks", middleware, SearchAllTask)
router.get("/tasks/:goalId", middleware, SearchTaskById)
router.put("/tasks/:id/status", middleware, updateTask);
router.delete("/deletetask/:id", middleware, deleteTask);

module.exports=router;