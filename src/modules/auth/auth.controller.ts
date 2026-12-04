import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response";
import { registerOrganization } from "./auth.service";
import type { RegisterInput } from "./auth.schema";

export const register: RequestHandler = async (req, res) => {
  const input = req.body as RegisterInput;

  const result = await registerOrganization(input);

  return sendSuccess(res, 201, {
    message: "Organization registered successfully",
    data: result,
  });
};
