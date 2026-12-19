const express=require('express');
const mongoose=require('mongoose');
const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('./schemas/userSchema');
const goalModel=require('./schemas/goalSchema');
const taskModel=require('./schemas/taskSchema');
require('dotenv').config();
const helmet=require('helmet');
const limiter=require('express-rate-limit');
const cors=require('cors')
//Creating a server
const app=express();
app.use(express.json())
app.use(helmet())
app.use(cors())
const rateLimit=limiter.rateLimit({windowMs:5*60*1000,limit:5,message:"Please try after 5 min"})

app.use("/login",rateLimit)
app.use("/register",rateLimit)

function middleware(req, res, next) {

    let authHeader = req.headers.authorization;

    if (!authHeader) {
        return  res.status(401).send({"message":"Unauthorized User"});
    }

    let token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).send({"message":"Unauthorized User"});
    }

    jwt.verify(token, process.env.secret_key, (err, success) => {

        if (err) {
            return res.status(401).send("Token is Invalid");
        }
        req.user = success;  // IMPORTANT LINE
        next();
        
    });
}
//Auth Middleware
function AuthMiddleware(req,res,next)
{
    if(req.user.role!="admin"){
       return res.status(401).send({"message":"Only admins are allowed"})
    }
    else
    {
        next()
    }

}

//Register Endpoint
app.post("/register",(req,res)=>{
    let userCred=req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hpass)=>{
            userCred.password=hpass;
            let data=await userModel.create(userCred);
            res.status(201).send({"message":"User created successfully"})
        })
    }
    catch(err)
    {
        console.log(err);
    }
})

//Login Endpoint

app.post("/login", async (req, res) => {
    let userCred = req.body;

    try {
        let data = await userModel.findOne({
            email: userCred.email
        });

        if (!data) {
            return res.status(404).send({
                message: "User not found"
            });
        }

        bcrypt.compare(userCred.password, data.password, (err, success) => {

            if (err) {
                return res.status(500).send({
                    message: "Password verification failed"
                });
            }

            if (success) {

                jwt.sign({ _id: data._id,role:data.role,email: data.email,},process.env.secret_key,(err, token) => {
                        if (err) {
                            return res.status(500).send({
                                "message": "Token not generated"
                            });
                        }

                        res.send({
                            "message": "User login success",
                            "Token": token
                        });
                    }
                );

            } else {
                res.status(401).send({
                    "message": "Incorrect password"
                });
            }
        });

    } catch (err) {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
});


//add goals
app.post("/addgoals", middleware, async (req, res) => {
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
});

//Add tasks
app.post("/addtask", middleware, async (req, res) => {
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
});
//See Goals Endpoint
app.get("/allgoals",async(req,res)=>{
    try{
        let data=await goalModel.find();
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
})
//See all tasks of a user
app.get("/alltasks",async(req,res)=>{
    try{
        let data=await taskModel.find();
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
})
//See tasks of a particular goal
app.get("/tasks/:goalId",middleware,async(req,res)=>{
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
})

// Update status of a goal
app.patch("/goals/:id/status", middleware, async (req, res) => {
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
});

// Update Task Endpoint
app.patch("/tasks/:id/status", middleware, async (req, res) => {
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
});

//Delete goal
app.delete("/deletegoal/:id", middleware, async (req, res) => {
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
});

//Delete task
app.delete("/deletetask/:id", middleware, (req, res) => {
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
});

//USers Endpoint
app.get("/users",middleware,AuthMiddleware,async(req,res)=>{
    try{
        let data=await userModel.find().select("-password")
        res.status(200).send(data)
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
})

//Connecting to MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))

//Assigning a PORT number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 3030");
}
)
