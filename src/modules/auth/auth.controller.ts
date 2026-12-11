import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response";
import { registerOrganization } from "./auth.service";
import type { RegisterInput } from "./auth.schema";

import { loginOrganization } from "./auth.service";
import type { LoginInput } from "./auth.schema";

export const register: RequestHandler = async (req, res) => {
  const input = req.body as RegisterInput;

  const result = await registerOrganization(input);

  return sendSuccess(res, 201, {
    message: "Organization registered successfully",
    data: result,
  });
};

export const login: RequestHandler = async (req, res) => {
  const input = req.body as LoginInput;

  const result = await loginOrganization(input);

  return sendSuccess(res, 200, {
    message: "Login successful",
    data: result,
  });
};