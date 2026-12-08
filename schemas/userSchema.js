const mongoose=require('mongoose');

let userSchema=mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        minlength:[3,"Name must be atleast 3 char long"]
    },
    email:{
        type:String,
        required:[true,"Email is required"],
        unique:[true,"Email should be unique"]
    },
    password:{
        type:String,
        required:[true,"Password is required"],
        minlength:[8,"Password must be atleast 8 char long"]
    },
    role:{
        type:String,
        required:[true,"Please select your role"],
        enum:["user","admin"],
        default:"user"
    }
},{timestamps:true})

let userModel=mongoose.model("users",userSchema);
module.exports=userModel;