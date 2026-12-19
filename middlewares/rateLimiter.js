const limiter=require('express-rate-limit')

const rateLimit=limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"Please try after 5 min"
})

module.exports=rateLimit;