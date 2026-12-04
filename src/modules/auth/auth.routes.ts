import { Router } from "express";

import { register } from "./auth.controller";
import { validate } from "../../middleware/validate";
import { registerSchema } from "./auth.schema";

const router = Router();

router.post("/register", validate(registerSchema), register);

export default router;
