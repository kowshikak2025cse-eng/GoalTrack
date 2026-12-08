const express=require('express');
const mongoose=require('mongoose');
const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('./schemas/userSchema');
const goalModel=require('./schemas/goalSchema');
const taskModel=require('./schemas/taskSchema');

//Creating a server
const app=express();
app.use(express.json())


function middleware(req, res, next) {

    let authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).send("Token Not Found");
    }

    let token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).send("Token Not Found");
    }

    jwt.verify(token, "Target@9907", (err, success) => {

        if (err) {
            return res.status(401).send("Token is Invalid");
        }

        req.user = success;  // IMPORTANT LINE

        next();
    });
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
app.post("/login",async(req,res)=>{
    let userCred=req.body;
    try{
        let data=await userModel.findOne({email:userCred.email})
        if(!data)
        {
            res.send({"message":"User not found"})
        }
        else
        {
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success)
                {
                    jwt.sign(userCred.email,"Target@9907",(err,token)=>{
                        if(token)
                        {
                            res.send({"message":"User login success","Token":token})
                        }
                        else
                        {
                            res.send({"message":"Token not generated"})
                        }
                    })
                }
                else
                {
                    res.send({"message":"Incorrect password"})
                }
            })
        }
    }
    catch(err)
    {
        console.log(err);
    }
})

//add goals
app.post("/goals", middleware, async (req, res) => {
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
  } catch (err) {
    return res.status(400).json({ message: err.message || "Failed to add goal" });
  }
});

//See Goals Endpoint
app.get("/goals",async(req,res)=>{
    try{
        let data=await goalModel.find();
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
})
//Connecting to MongoDB
mongoose.connect('mongodb://localhost:27017/GoalTrack')
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))

//Assigning a PORT number
app.listen(3030,()=>{
    console.log("Server is running on port 3030");
}
)