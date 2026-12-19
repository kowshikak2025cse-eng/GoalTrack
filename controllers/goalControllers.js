const goalModel=require('../models/goalSchema');
const taskModel=require('../models/taskSchema');

const addGoal=async (req, res) => {
  try {
    const { title, description, startDate, deadline, status } = req.body;

    if (startDate && deadline && new Date(deadline) < new Date(startDate)) {
      return res.status(400).json({ message: "Deadline must be on or after startDate" });
    }

    const goal = await goalModel.create({
      userId: req.user._id,
      title,
      description,
      startDate,
      deadline,
      status: status || "Active",
    });

    return res.status(201).json({ message: "Goal added successfully", goal });
  } 
  catch (err) {
    res.status(500).send({"message":"Server failed to load"});
    console.log(err);
  }
}

const searchAllGoal=async(req,res)=>{
    try{
        let data=await goalModel.find({ userId: req.user._id });
        res.send(data);
    }
    catch(err) {
        console.log(err)
    }
}

const updateGoal=async (req, res) => {
  try {
    const goalId = req.params.id;
    const { status } = req.body;

    if (!status) {
      return res.status(400).send("Status is required");
    }

    const updatedGoal = await goalModel.findOneAndUpdate(
      { _id: goalId, userId: req.user._id },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!updatedGoal) {
      return res.status(404).send("Goal not found");
    }

    return res.send("Goal Status Updated");
  } catch (err) {
    console.log(err);
    return res.status(500).send({ message: "Server failed to load" });
  }
}

const deleteGoal=async (req, res) => {
    try {
        let goalId = req.params.id;

        let deletedGoal = await goalModel.findOneAndDelete({
            _id: goalId,
            userId: req.user._id
        });

        if (!deletedGoal) {
            return res.status(404).send("Goal not found");
        }

        await taskModel.deleteMany({
            goalId: goalId,
            userId: req.user._id
        });

        res.send("Goal and its tasks deleted successfully");
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to delete goal"
        });
    }
}

module.exports={addGoal,searchAllGoal,updateGoal,deleteGoal};