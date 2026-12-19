const jwt=require('jsonwebtoken');

const middleware=(req, res, next)=>{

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
        req.user = success;  
        next();
        
    });
}

const adminMiddleware=(req,res,next)=>
{
    if(req.user.role!="admin"){
       return res.status(401).send({"message":"Only admins are allowed"})
    }
    else
    {
        next()
    }
}


module.exports={middleware,adminMiddleware};
