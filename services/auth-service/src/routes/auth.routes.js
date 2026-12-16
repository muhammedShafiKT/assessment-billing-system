import express from "express";
import {
  register,
  login,
  getme,
  refreshaccess,
  logout,
  updateName,
} from "../controllers/auth.controller.js";
import verifytoken from "../utils/verifytoken.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/getme", verifytoken, getme);
router.post("/refresh", refreshaccess);
router.post("/logout", logout);
router.patch("/update-name", verifytoken, updateName);

export default router;
