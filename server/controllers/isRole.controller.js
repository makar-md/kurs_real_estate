export async function userIsLogin(req,res){
    res.status(200).json({ message: "ok", user: req.user});
}

export async function userIsAdmin(req,res){
    res.status(200).json({ message: "ok",user: req.user});
}