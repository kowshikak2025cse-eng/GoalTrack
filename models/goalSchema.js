const mongoose=require('mongoose');

const goalSchema=new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"User Id is required"]
    },
    title:{
        type:String,
        required:[true,"Title is required"]
    },
    description:{
        type:String,
        required:[true,"Description is required"]
    },
    startDate: {
        type: Date,
        required:[true,"Start date is required"]
    },
    deadline: {
        type: Date,
        required:[true,"Deadline is required"]
    },
    status: {
        type: String,
        enum: ["Active", "Completed"],
        default: "Active"
    }
},{timestamps:true})

const goalModel=mongoose.model("goals",goalSchema);
module.exports=goalModel;