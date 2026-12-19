const mongoose=require('mongoose');

let taskSchema=mongoose.Schema({
    userId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"users",
            required:[true,"User Id is required"]
        },
    goalId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"goals",
            required:[true,"Goal Id is required"]
    },
    taskName:{
        type:String,
        required:[true,"Task Name is required"]
    },
    dueDate:{
        type:Date,
        required:[true,"Due date is required"]
    },
    isCompleted:{
        type:Boolean,
        default:false
    },
    completedAt: {
    type: Date,
    default: null
    }
},{timestamps:true})

let taskModel=mongoose.model("tasks",taskSchema);
module.exports=taskModel;