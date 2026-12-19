import { Router } from "express";
import {
  submitResearch, getStatus, getResult, getTrace, listArchitectures,
  getHistory, compareArchitectures
} from "../controllers/researchController.js";

const router = Router();
router.post("/query", submitResearch);
router.post("/compare", compareArchitectures);
router.get("/architectures", listArchitectures);
router.get("/history", getHistory);
router.get("/:id/status", getStatus);
router.get("/:id/result", getResult);
router.get("/:id/trace", getTrace);
export default router;
