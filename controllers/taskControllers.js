const taskModel=require('../models/taskSchema');
const goalModel = require('../models/goalSchema');
const addTask=async (req, res) => {
    try {
        const { goalId, taskName, dueDate } = req.body;

        // Check whether the goal belongs to this user
        const goal = await goalModel.findOne({
            _id: goalId,
            userId: req.user._id
        });

        if (!goal) {
            return res.status(404).send({
                "message": "Goal not found"
            });
        }

        const task = await taskModel.create({
            userId: req.user._id,
            goalId,
            taskName,
            dueDate
        });

        res.status(201).send({
            "message": "Task added successfully",
            "Task":task
        });
    }
    catch (err) {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
}

const SearchAllTask=async(req,res)=>{
    try{
        let data=await taskModel.find({ userId: req.user._id });
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
}

const SearchTaskById=async(req,res)=>{
    let  task=req.params.goalId;
    try{
        let data=await taskModel.find({goalId:task})
        if(!data)
        {
            res.status(404).send({"message":"Task not found"})
    }
        else
        {
        res.status(200).send(data)
        }
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
}

const updateTask=async (req, res) => {
  try {
    const taskId = req.params.id;
    const { isCompleted, completedAt } = req.body;

    if (typeof isCompleted !== "boolean") {
      return res.status(400).send("isCompleted is required (true or false)");
    }

    const updatedTask = await taskModel.findOneAndUpdate(
      { _id: taskId, userId: req.user._id },
      {
        $set: {
          isCompleted,
          completedAt: isCompleted ? (completedAt || new Date()) : null,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updatedTask) {
      return res.status(404).send("Task not found");
    }

    return res.send({
      message: "Task Completion Updated",
      data: updatedTask,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send({ message: "Server failed to load" });
  }
}

const deleteTask=(req, res) => {
    let taskId = req.params.id;

    taskModel.findOneAndDelete({
        _id: taskId,
        userId: req.user._id
    })
    .then((deletedTask) => {
        if (!deletedTask) {
            return res.status(404).send("Task not found");
        }

        res.send("Task Deleted Successfully");
    })
    .catch((err) => {
        console.log(err);
        res.status(500).send({
            message: "Server failed to delete task"
        });
    });
}

module.exports={addTask,SearchAllTask,SearchTaskById,updateTask,deleteTask};
