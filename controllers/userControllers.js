const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('../models/userSchema');

//Register Endpoint
const Register=(req,res)=>{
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
}

//Login Endpoint
const Login=async (req, res) => {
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
}

const User=async(req,res)=>{
    try{
        let data=await userModel.find().select("-password")
        res.status(200).send(data)
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
}

module.exports={Login,Register,User};
